import { z } from "zod";

export const questionInputSchema = z.object({
  domainId: z.string().uuid(),
  stem: z.string().min(10),
  difficulty: z.enum(["easy", "moderate", "hard"]).default("moderate"),
  legalCitations: z.array(z.string()).default([]),
  tags: z.array(z.string()).default([]),
  correctRationale: z.string().min(5),
  referenceModule: z.string().nullable().default(null),
  options: z
    .array(
      z.object({
        label: z.string().min(1).max(4),
        content: z.string().min(1),
        isCorrect: z.boolean(),
        rationale: z.string().min(5),
      }),
    )
    .min(2)
    .refine((options) => options.filter((option) => option.isCorrect).length === 1, {
      message: "Exactly one option must be marked correct.",
    })
    .refine((options) => new Set(options.map((option) => option.label)).size === options.length, {
      message: "Option labels must be unique.",
    }),
});

export type QuestionInput = z.infer<typeof questionInputSchema>;
