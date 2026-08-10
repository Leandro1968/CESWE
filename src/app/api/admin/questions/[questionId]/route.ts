import { NextResponse } from "next/server";

import { getAdminContext, isAdminContext, writeLog } from "@/lib/admin-guard";
import { questionInputSchema } from "@/lib/question-schema";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request, { params }: { params: { questionId: string } }) {
  const context = await getAdminContext();
  if (!isAdminContext(context)) {
    return NextResponse.json({ error: context.error }, { status: context.status });
  }

  const parsed = questionInputSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }
  const input = parsed.data;

  const { error } = await context.supabase
    .from("questions")
    .update({
      domain_id: input.domainId,
      stem: input.stem,
      difficulty: input.difficulty,
      legal_citations: input.legalCitations,
      tags: input.tags,
      correct_rationale: input.correctRationale,
      reference_module: input.referenceModule,
      updated_at: new Date().toISOString(),
    })
    .eq("id", params.questionId);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await context.supabase.from("question_options").delete().eq("question_id", params.questionId);
  const { error: optionError } = await context.supabase.from("question_options").insert(
    input.options.map((option) => ({
      question_id: params.questionId,
      label: option.label,
      content: option.content,
      is_correct: option.isCorrect,
      rationale: option.rationale,
    })),
  );
  if (optionError) {
    return NextResponse.json({ error: optionError.message }, { status: 500 });
  }

  await writeLog(context, "question.updated", "questions", params.questionId, { stem: input.stem });
  return NextResponse.json({ id: params.questionId });
}

export async function DELETE(_request: Request, { params }: { params: { questionId: string } }) {
  const context = await getAdminContext();
  if (!isAdminContext(context)) {
    return NextResponse.json({ error: context.error }, { status: context.status });
  }

  // Questions referenced by an attempt cannot be removed, so they are retired instead.
  const { count } = await context.supabase
    .from("attempt_questions")
    .select("id", { count: "exact", head: true })
    .eq("question_id", params.questionId);

  if ((count ?? 0) > 0) {
    const { error } = await context.supabase
      .from("questions")
      .update({ is_active: false })
      .eq("id", params.questionId);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    await writeLog(context, "question.retired", "questions", params.questionId, { reason: "used in attempts" });
    return NextResponse.json({ retired: true });
  }

  const { error } = await context.supabase.from("questions").delete().eq("id", params.questionId);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await writeLog(context, "question.deleted", "questions", params.questionId);
  return NextResponse.json({ deleted: true });
}
