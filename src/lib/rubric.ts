import { z } from "zod";

export const rubricCriterionSchema = z.object({
  key: z.string(),
  label: z.string(),
  weight: z.number().min(1).max(100),
  descriptor: z.string(),
});

export type RubricCriterion = z.infer<typeof rubricCriterionSchema>;

export const rubricCriteriaSchema = z.array(rubricCriterionSchema).min(1);

export const STRICTNESS_GUIDANCE: Record<number, string> = {
  1: "Lenient: award credit wherever the candidate demonstrates partial understanding.",
  2: "Slightly lenient: reward intent, but deduct for unsupported assertions.",
  3: "Balanced: award marks strictly in proportion to the evidence present in the response.",
  4: "Strict: require explicit reasoning, authority and sequencing before awarding high marks.",
  5: "Very strict: apply Career Executive Service panel standards; only fully substantiated, implementable answers may exceed 80.",
};

export const essayEvaluationSchema = z.object({
  criteria: z
    .array(
      z.object({
        key: z.string().describe("The rubric criterion key being scored."),
        score: z.number().min(0).max(100).describe("Score out of 100 for this criterion."),
        justification: z
          .string()
          .describe("Evidence-based justification quoting or referencing the candidate's own text."),
        improvements: z
          .array(z.string())
          .describe("Specific, actionable improvements for this criterion."),
      }),
    )
    .describe("One entry per rubric criterion, in the order supplied."),
  overallFeedback: z
    .string()
    .describe("A concise overall appraisal of the response as an executive-level submission."),
});

export type EssayEvaluation = z.infer<typeof essayEvaluationSchema>;

export function weightedOverall(
  evaluation: EssayEvaluation,
  criteria: RubricCriterion[],
): number {
  const totalWeight = criteria.reduce((sum, criterion) => sum + criterion.weight, 0);
  if (totalWeight === 0) return 0;
  const weighted = criteria.reduce((sum, criterion) => {
    const scored = evaluation.criteria.find((entry) => entry.key === criterion.key);
    return sum + (scored?.score ?? 0) * criterion.weight;
  }, 0);
  return Math.round((weighted / totalWeight) * 100) / 100;
}
