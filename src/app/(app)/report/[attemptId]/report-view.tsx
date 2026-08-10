"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { CheckCircle2, ChevronDown, Download, XCircle } from "lucide-react";

import { MasteryChart } from "@/components/charts/mastery-chart";
import { ReportDocument } from "@/components/report/report-pdf";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Difficulty } from "@/lib/database.types";
import type { AttemptReport, DerivedTrait } from "@/lib/scoring/types";
import { cn, formatDateTime, formatSeconds } from "@/lib/utils";

const PDFDownloadLink = dynamic(
  () => import("@react-pdf/renderer").then((mod) => mod.PDFDownloadLink),
  { ssr: false, loading: () => <span className="text-xs text-subtle">Preparing PDF…</span> },
);

export interface ReviewItem {
  position: number;
  stem: string;
  difficulty: Difficulty;
  domainName: string;
  correctRationale: string;
  legalCitations: string[];
  referenceModule: string | null;
  selectedOptionId: string | null;
  isCorrect: boolean;
  timeSpentMs: number;
  options: { id: string; label: string; content: string; is_correct: boolean; rationale: string }[];
}

const PATTERN_LABELS: Record<AttemptReport["cognitiveEfficiency"]["pattern"], string> = {
  "fast-accurate": "Fast and accurate",
  "deliberate-accurate": "Deliberate and accurate",
  "deliberate-inaccurate": "Deliberate but inaccurate",
  "rushed-inaccurate": "Rushed and inaccurate",
  "insufficient-data": "Insufficient data",
};

export function ReportView({
  attemptId,
  candidateName,
  startedAt,
  submittedAt,
  mode,
  report,
  items,
}: {
  attemptId: string;
  candidateName: string;
  startedAt: string;
  submittedAt: string | null;
  mode: string;
  report: AttemptReport;
  items: ReviewItem[];
}) {
  const chartData = report.domains.map((domain) => ({ name: domain.name, value: domain.percentage }));

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-ink">Performance report</h1>
          <p className="text-sm text-subtle">
            {candidateName} · {mode} · started {formatDateTime(startedAt)}
            {submittedAt ? ` · submitted ${formatDateTime(submittedAt)}` : ""}
          </p>
        </div>
        <Button asChild variant="outline">
          <PDFDownloadLink
            document={
              <ReportDocument
                report={report}
                candidateName={candidateName}
                submittedAt={submittedAt}
                mode={mode}
              />
            }
            fileName={`ceswe-report-${attemptId}.pdf`}
          >
            <span className="inline-flex items-center gap-2">
              <Download className="h-4 w-4" /> Download PDF
            </span>
          </PDFDownloadLink>
        </Button>
      </header>

      <Card>
        <CardContent className="grid gap-6 p-6 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-xs uppercase tracking-wide text-subtle">Overall rating</p>
            <p
              className={cn(
                "mt-1 text-3xl font-semibold",
                report.passed ? "text-emerald-300" : "text-red-300",
              )}
            >
              {report.passed ? "PASSED" : "FAILED"}
            </p>
            <p className="text-xs text-subtle">Benchmark {report.passingThreshold}%</p>
          </div>
          <Metric label="Score" value={`${report.scorePercentage}%`} hint={`${report.correct}/${report.totalQuestions} correct`} />
          <Metric
            label="Items answered"
            value={`${report.answered}/${report.totalQuestions}`}
            hint={`${report.totalQuestions - report.answered} left blank`}
          />
          <Metric
            label="Time used"
            value={formatSeconds(report.timeUsedSeconds)}
            hint={`of ${formatSeconds(report.timeAllowedSeconds)} allowed`}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Sub-domain breakdown</CardTitle>
          <CardDescription>
            Bars below the {report.passingThreshold}% benchmark are highlighted in red.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <MasteryChart data={chartData} threshold={report.passingThreshold} />
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-wide text-subtle">
                <tr className="border-b border-line/50">
                  <th className="py-2 pr-4">Sub-domain</th>
                  <th className="py-2 pr-4">Correct</th>
                  <th className="py-2 pr-4">Score</th>
                  <th className="py-2 pr-4">Avg. time / item</th>
                  <th className="py-2">Correct per minute</th>
                </tr>
              </thead>
              <tbody>
                {report.domains.map((domain) => (
                  <tr key={domain.domainId} className="border-b border-line/30 last:border-0">
                    <td className="py-2 pr-4 text-ink">{domain.name}</td>
                    <td className="py-2 pr-4 text-subtle">
                      {domain.correct}/{domain.total}
                    </td>
                    <td className="py-2 pr-4 text-ink">{domain.percentage}%</td>
                    <td className="py-2 pr-4 text-subtle">{Math.round(domain.averageTimeMs / 1000)}s</td>
                    <td className="py-2 text-subtle">{domain.efficiencyIndex}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Cognitive efficiency</CardTitle>
            <CardDescription>Speed versus accuracy computed from your response telemetry.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <Row label="Pattern" value={PATTERN_LABELS[report.cognitiveEfficiency.pattern]} />
            <Row label="Speed-accuracy index" value={report.cognitiveEfficiency.speedAccuracyIndex.toString()} />
            <Row
              label="Average time per item"
              value={`${Math.round(report.cognitiveEfficiency.averageTimeMs / 1000)}s`}
            />
            <Row
              label="Average time — correct items"
              value={
                report.cognitiveEfficiency.averageTimeCorrectMs === null
                  ? "No correct items"
                  : `${Math.round(report.cognitiveEfficiency.averageTimeCorrectMs / 1000)}s`
              }
            />
            <Row
              label="Average time — incorrect items"
              value={
                report.cognitiveEfficiency.averageTimeIncorrectMs === null
                  ? "No incorrect items"
                  : `${Math.round(report.cognitiveEfficiency.averageTimeIncorrectMs / 1000)}s`
              }
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Decision-making profile</CardTitle>
            <CardDescription>
              Each index states the data it is derived from. Traits without sufficient tagged items are
              reported as insufficient data rather than estimated.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <Trait label="Risk tolerance" trait={report.decisionProfile.riskTolerance} />
            <Trait label="Administrative ethical alignment" trait={report.decisionProfile.ethicalAlignment} />
            <Trait label="Strategic prioritisation" trait={report.decisionProfile.strategicPrioritisation} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Targeted study plan</CardTitle>
          <CardDescription>Generated from the specific items you missed in this attempt.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {report.recommendations.length === 0 ? (
            <p className="text-sm text-subtle">
              No deficiencies were detected against the {report.passingThreshold}% benchmark in this attempt.
            </p>
          ) : (
            report.recommendations.map((recommendation, index) => (
              <div
                key={`${recommendation.title}-${index}`}
                className="rounded-xl border border-line/60 bg-surface/40 p-4"
              >
                <div className="mb-1 flex items-center gap-2">
                  <Badge
                    tone={
                      recommendation.priority === "critical"
                        ? "danger"
                        : recommendation.priority === "high"
                          ? "warning"
                          : "neutral"
                    }
                  >
                    {recommendation.priority}
                  </Badge>
                  <p className="font-medium text-ink">{recommendation.title}</p>
                </div>
                <p className="text-sm text-subtle">{recommendation.detail}</p>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Item-by-item review</CardTitle>
          <CardDescription>
            Every option carries an explicit justification: why the key is correct and why each distractor
            is not.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {items.map((item) => (
            <ReviewRow key={item.position} item={item} />
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

function ReviewRow({ item }: { item: ReviewItem }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-xl border border-line/60 bg-surface/40">
      <button
        type="button"
        className="flex w-full items-start gap-3 p-4 text-left"
        onClick={() => setOpen((value) => !value)}
      >
        {item.isCorrect ? (
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
        ) : (
          <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
        )}
        <span className="flex-1">
          <span className="block text-sm text-ink">
            {item.position}. {item.stem}
          </span>
          <span className="mt-1 block text-xs text-subtle">
            {item.domainName} · {item.difficulty} · {Math.round(item.timeSpentMs / 1000)}s
            {item.selectedOptionId ? "" : " · left blank"}
          </span>
        </span>
        <ChevronDown className={cn("h-4 w-4 shrink-0 text-subtle transition", open && "rotate-180")} />
      </button>

      {open ? (
        <div className="space-y-3 border-t border-line/50 p-4">
          {item.options.map((option) => (
            <div
              key={option.id}
              className={cn(
                "rounded-xl border p-3 text-sm",
                option.is_correct
                  ? "border-emerald-400/50 bg-emerald-500/10"
                  : "border-line/50 bg-elevated/40",
              )}
            >
              <p className="mb-1 font-medium text-ink">
                {option.label}. {option.content}
                {option.id === item.selectedOptionId ? " — your answer" : ""}
              </p>
              <p className={option.is_correct ? "text-emerald-200" : "text-subtle"}>
                {option.is_correct
                  ? `Why option ${option.label} is correct: ${option.rationale}`
                  : `Why option ${option.label} is wrong: ${option.rationale}`}
              </p>
            </div>
          ))}
          <p className="text-sm text-subtle">{item.correctRationale}</p>
          {item.legalCitations.length ? (
            <p className="text-xs text-subtle">Authorities: {item.legalCitations.join(" · ")}</p>
          ) : null}
          {item.referenceModule ? (
            <p className="text-xs text-subtle">Reference module: {item.referenceModule}</p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function Metric({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-subtle">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-ink">{value}</p>
      {hint ? <p className="text-xs text-subtle">{hint}</p> : null}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-line/40 pb-2 last:border-0 last:pb-0">
      <span className="text-subtle">{label}</span>
      <span className="text-ink">{value}</span>
    </div>
  );
}

function Trait({ label, trait }: { label: string; trait: DerivedTrait }) {
  return (
    <div className="rounded-xl border border-line/50 bg-surface/40 p-3">
      <div className="flex items-center justify-between gap-3">
        <span className="font-medium text-ink">{label}</span>
        <span className="text-ink">
          {trait.score === null ? "Insufficient data" : `${trait.score}`}
          <span className="ml-1 text-xs text-subtle">n={trait.sampleSize}</span>
        </span>
      </div>
      <p className="mt-1 text-xs text-subtle">{trait.basis}</p>
    </div>
  );
}
