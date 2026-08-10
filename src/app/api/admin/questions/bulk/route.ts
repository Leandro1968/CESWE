import { NextResponse } from "next/server";
import { z } from "zod";

import { getAdminContext, isAdminContext, writeLog } from "@/lib/admin-guard";
import type { DomainRow } from "@/lib/database.types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const rowSchema = z.object({
  domainCode: z.string().min(1),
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
    }),
});

const bodySchema = z.object({ rows: z.array(z.unknown()).min(1).max(500) });

export async function POST(request: Request) {
  const context = await getAdminContext();
  if (!isAdminContext(context)) {
    return NextResponse.json({ error: context.error }, { status: context.status });
  }

  const parsed = bodySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const { data: domainData } = await context.supabase.from("domains").select("*");
  const domains = (domainData ?? []) as DomainRow[];
  const domainByCode = new Map(domains.map((domain) => [domain.code, domain.id]));

  const errors: { row: number; message: string }[] = [];
  let inserted = 0;

  for (let index = 0; index < parsed.data.rows.length; index += 1) {
    const raw = parsed.data.rows[index];
    const rowResult = rowSchema.safeParse(raw);
    if (!rowResult.success) {
      errors.push({ row: index + 1, message: rowResult.error.issues[0].message });
      continue;
    }
    const row = rowResult.data;
    const domainId = domainByCode.get(row.domainCode);
    if (!domainId) {
      errors.push({ row: index + 1, message: `Unknown domain code "${row.domainCode}".` });
      continue;
    }

    const { data, error } = await context.supabase
      .from("questions")
      .insert({
        domain_id: domainId,
        stem: row.stem,
        difficulty: row.difficulty,
        legal_citations: row.legalCitations,
        tags: row.tags,
        correct_rationale: row.correctRationale,
        reference_module: row.referenceModule,
        is_active: true,
        created_by: context.profile.id,
      })
      .select("id")
      .single();
    if (error || !data) {
      errors.push({ row: index + 1, message: error?.message ?? "Insert failed." });
      continue;
    }

    const questionId = (data as { id: string }).id;
    const { error: optionError } = await context.supabase.from("question_options").insert(
      row.options.map((option) => ({
        question_id: questionId,
        label: option.label,
        content: option.content,
        is_correct: option.isCorrect,
        rationale: option.rationale,
      })),
    );
    if (optionError) {
      await context.supabase.from("questions").delete().eq("id", questionId);
      errors.push({ row: index + 1, message: optionError.message });
      continue;
    }
    inserted += 1;
  }

  await writeLog(context, "question.bulk_upload", "questions", null, {
    inserted,
    failed: errors.length,
  });

  return NextResponse.json({ inserted, errors });
}
