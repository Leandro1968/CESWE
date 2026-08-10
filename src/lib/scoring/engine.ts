import type {
  AttemptReport,
  CognitiveEfficiency,
  DecisionProfile,
  DerivedTrait,
  DomainResult,
  ScoredResponse,
  StudyRecommendation,
} from "@/lib/scoring/types";

const ETHICS_KEYWORDS = ["ethic", "accountab", "conduct", "integrity", "ra 6713", "ra6713"];
const STRATEGY_KEYWORDS = ["strateg", "prioriti", "planning", "policy", "decision", "management"];

function round(value: number, digits = 2): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function average(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function matches(response: ScoredResponse, keywords: string[]): boolean {
  const haystack = [
    response.domainCode,
    response.domainName,
    response.referenceModule ?? "",
    ...response.tags,
    ...response.legalCitations,
  ]
    .join(" ")
    .toLowerCase();
  return keywords.some((keyword) => haystack.includes(keyword));
}

function accuracyOf(responses: ScoredResponse[]): number | null {
  if (responses.length === 0) return null;
  const correct = responses.filter((response) => response.isCorrect).length;
  return round((correct / responses.length) * 100);
}

export function buildDomainResults(responses: ScoredResponse[]): DomainResult[] {
  const grouped = new Map<string, ScoredResponse[]>();
  responses.forEach((response) => {
    const bucket = grouped.get(response.domainId) ?? [];
    bucket.push(response);
    grouped.set(response.domainId, bucket);
  });

  return Array.from(grouped.entries())
    .map(([domainId, items]) => {
      const correct = items.filter((item) => item.isCorrect).length;
      const totalMinutes = items.reduce((sum, item) => sum + item.timeSpentMs, 0) / 60_000;
      return {
        domainId,
        code: items[0].domainCode,
        name: items[0].domainName,
        total: items.length,
        answered: items.filter((item) => item.answered).length,
        correct,
        percentage: round((correct / items.length) * 100),
        averageTimeMs: Math.round(average(items.map((item) => item.timeSpentMs))),
        efficiencyIndex: totalMinutes > 0 ? round(correct / totalMinutes) : 0,
      } satisfies DomainResult;
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function buildCognitiveEfficiency(
  responses: ScoredResponse[],
  domains: DomainResult[],
): CognitiveEfficiency {
  const timed = responses.filter((response) => response.timeSpentMs > 0);
  const correctTimes = timed.filter((r) => r.isCorrect).map((r) => r.timeSpentMs);
  const incorrectTimes = timed.filter((r) => !r.isCorrect).map((r) => r.timeSpentMs);
  const overallAverage = average(timed.map((r) => r.timeSpentMs));
  const accuracy = responses.length > 0 ? responses.filter((r) => r.isCorrect).length / responses.length : 0;
  const minutesPerItem = overallAverage / 60_000;
  const speedAccuracyIndex = minutesPerItem > 0 ? round((accuracy * 100) / minutesPerItem) : 0;

  let pattern: CognitiveEfficiency["pattern"] = "insufficient-data";
  if (timed.length >= 5) {
    const fast = minutesPerItem <= 1;
    const accurate = accuracy >= 0.7;
    if (fast && accurate) pattern = "fast-accurate";
    else if (!fast && accurate) pattern = "deliberate-accurate";
    else if (!fast && !accurate) pattern = "deliberate-inaccurate";
    else pattern = "rushed-inaccurate";
  }

  return {
    averageTimeMs: Math.round(overallAverage),
    averageTimeCorrectMs: correctTimes.length ? Math.round(average(correctTimes)) : null,
    averageTimeIncorrectMs: incorrectTimes.length ? Math.round(average(incorrectTimes)) : null,
    speedAccuracyIndex,
    pattern,
    perDomain: domains.map((domain) => {
      const items = responses.filter((response) => response.domainId === domain.domainId);
      const domainMinutes = average(items.map((item) => item.timeSpentMs)) / 60_000;
      const domainAccuracy = domain.percentage;
      return {
        domainId: domain.domainId,
        name: domain.name,
        averageTimeMs: domain.averageTimeMs,
        accuracy: domainAccuracy,
        index: domainMinutes > 0 ? round(domainAccuracy / domainMinutes) : 0,
      };
    }),
  };
}

export function buildDecisionProfile(responses: ScoredResponse[]): DecisionProfile {
  const answered = responses.filter((response) => response.answered);
  const medianTime = average(responses.map((response) => response.timeSpentMs));

  // Risk tolerance: share of items committed to rather than left blank, adjusted by how
  // often the candidate answered hard items in well below their own average deliberation time.
  const hardItems = responses.filter((response) => response.difficulty === "hard");
  const impulsiveHard = hardItems.filter(
    (response) => response.answered && medianTime > 0 && response.timeSpentMs < medianTime * 0.5,
  ).length;
  const commitmentRate = responses.length ? answered.length / responses.length : 0;
  const impulsivity = hardItems.length ? impulsiveHard / hardItems.length : 0;
  const riskTolerance: DerivedTrait = {
    score: responses.length ? round((commitmentRate * 0.6 + impulsivity * 0.4) * 100) : null,
    sampleSize: responses.length,
    basis:
      "60% weight on the share of items committed to rather than left blank, 40% on hard items answered in under half of your own average deliberation time.",
  };

  const ethicsItems = responses.filter((response) => matches(response, ETHICS_KEYWORDS));
  const ethicalAlignment: DerivedTrait = {
    score: accuracyOf(ethicsItems),
    sampleSize: ethicsItems.length,
    basis:
      "Accuracy on items tagged or cited under public accountability, ethical conduct and integrity (for example RA 6713).",
  };

  const strategyItems = responses.filter((response) => matches(response, STRATEGY_KEYWORDS));
  const strategicPrioritisation: DerivedTrait = {
    score: accuracyOf(strategyItems),
    sampleSize: strategyItems.length,
    basis: "Accuracy on management, planning, policy and prioritisation items.",
  };

  return { riskTolerance, ethicalAlignment, strategicPrioritisation };
}

export function buildRecommendations(
  responses: ScoredResponse[],
  domains: DomainResult[],
  cognitive: CognitiveEfficiency,
  threshold: number,
): StudyRecommendation[] {
  const recommendations: StudyRecommendation[] = [];

  domains
    .filter((domain) => domain.percentage < threshold)
    .sort((a, b) => a.percentage - b.percentage)
    .forEach((domain) => {
      const missed = responses.filter(
        (response) => response.domainId === domain.domainId && !response.isCorrect,
      );
      const modules = Array.from(
        new Set(missed.map((item) => item.referenceModule).filter((value): value is string => Boolean(value))),
      );
      const citations = Array.from(new Set(missed.flatMap((item) => item.legalCitations)));
      const detailParts = [
        `You scored ${domain.percentage}% against a ${threshold}% benchmark (${domain.correct}/${domain.total} correct).`,
      ];
      if (modules.length) {
        detailParts.push(`Re-study: ${modules.join("; ")}.`);
      }
      if (citations.length) {
        detailParts.push(`Review the cited authorities: ${citations.join("; ")}.`);
      }
      recommendations.push({
        priority: domain.percentage < threshold - 20 ? "critical" : "high",
        title: `Rebuild ${domain.name}`,
        detail: detailParts.join(" "),
        citations,
      });
    });

  cognitive.perDomain
    .filter((entry) => entry.accuracy >= threshold && entry.averageTimeMs > cognitive.averageTimeMs * 1.4)
    .forEach((entry) => {
      recommendations.push({
        priority: "moderate",
        title: `Increase working speed in ${entry.name}`,
        detail: `Accuracy is at benchmark (${entry.accuracy}%) but you spend ${Math.round(
          entry.averageTimeMs / 1000,
        )}s per item versus your ${Math.round(cognitive.averageTimeMs / 1000)}s overall average. Drill timed sets to compress elimination time.`,
        citations: [],
      });
    });

  if (cognitive.pattern === "rushed-inaccurate") {
    recommendations.push({
      priority: "critical",
      title: "Slow down before committing to an option",
      detail:
        "Your responses average under a minute per item while accuracy sits below 70%. Force a full elimination pass over every option before selecting.",
      citations: [],
    });
  }

  const blank = responses.filter((response) => !response.answered).length;
  if (blank > 0) {
    recommendations.push({
      priority: "high",
      title: `Close out ${blank} unanswered item${blank === 1 ? "" : "s"}`,
      detail:
        "Unanswered items are scored as incorrect. Practise time-boxing so that every item receives a committed answer before the timer expires.",
      citations: [],
    });
  }

  return recommendations;
}

export function buildAttemptReport(params: {
  responses: ScoredResponse[];
  passingThreshold: number;
  timeAllowedSeconds: number;
  timeUsedSeconds: number;
}): AttemptReport {
  const { responses, passingThreshold, timeAllowedSeconds, timeUsedSeconds } = params;
  const correct = responses.filter((response) => response.isCorrect).length;
  const scorePercentage = responses.length ? round((correct / responses.length) * 100) : 0;
  const domains = buildDomainResults(responses);
  const cognitiveEfficiency = buildCognitiveEfficiency(responses, domains);

  return {
    generatedAt: new Date().toISOString(),
    totalQuestions: responses.length,
    answered: responses.filter((response) => response.answered).length,
    correct,
    scorePercentage,
    passingThreshold,
    passed: scorePercentage >= passingThreshold,
    timeAllowedSeconds,
    timeUsedSeconds,
    domains,
    cognitiveEfficiency,
    decisionProfile: buildDecisionProfile(responses),
    recommendations: buildRecommendations(responses, domains, cognitiveEfficiency, passingThreshold),
  };
}
