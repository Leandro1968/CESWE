import type { Difficulty } from "@/lib/database.types";

export interface ScoredResponse {
  questionId: string;
  domainId: string;
  domainCode: string;
  domainName: string;
  difficulty: Difficulty;
  tags: string[];
  legalCitations: string[];
  referenceModule: string | null;
  answered: boolean;
  isCorrect: boolean;
  timeSpentMs: number;
}

export interface DomainResult {
  domainId: string;
  code: string;
  name: string;
  total: number;
  answered: number;
  correct: number;
  percentage: number;
  averageTimeMs: number;
  /** Correct answers per minute spent in the domain. */
  efficiencyIndex: number;
}

export interface CognitiveEfficiency {
  averageTimeMs: number;
  averageTimeCorrectMs: number | null;
  averageTimeIncorrectMs: number | null;
  /** Accuracy divided by average minutes per item; higher = faster and more accurate. */
  speedAccuracyIndex: number;
  pattern: "deliberate-accurate" | "fast-accurate" | "deliberate-inaccurate" | "rushed-inaccurate" | "insufficient-data";
  perDomain: { domainId: string; name: string; averageTimeMs: number; accuracy: number; index: number }[];
}

export interface DerivedTrait {
  score: number | null;
  sampleSize: number;
  basis: string;
}

export interface DecisionProfile {
  riskTolerance: DerivedTrait;
  ethicalAlignment: DerivedTrait;
  strategicPrioritisation: DerivedTrait;
}

export interface StudyRecommendation {
  priority: "critical" | "high" | "moderate";
  title: string;
  detail: string;
  citations: string[];
}

export interface AttemptReport {
  generatedAt: string;
  totalQuestions: number;
  answered: number;
  correct: number;
  scorePercentage: number;
  passingThreshold: number;
  passed: boolean;
  timeAllowedSeconds: number;
  timeUsedSeconds: number;
  domains: DomainResult[];
  cognitiveEfficiency: CognitiveEfficiency;
  decisionProfile: DecisionProfile;
  recommendations: StudyRecommendation[];
}
