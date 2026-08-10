import { NextResponse } from "next/server";
import { getAdminContext, isAdminContext, writeLog } from "@/lib/admin-guard";
import { questionInputSchema } from "@/lib/question-schema";

export const dynamic = "force-dynamic";



export async function POST(request: Request) {
  const context = await getAdminContext();
  if (!isAdminContext(context)) {
    return NextResponse.json({ error: context.error }, { status: context.status });
  }

  const parsed = questionInputSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }
  const input = parsed.data;

  const { data, error } = await context.supabase
    .from("questions")
    .insert({
      domain_id: input.domainId,
      stem: input.stem,
      difficulty: input.difficulty,
      legal_citations: input.legalCitations,
      tags: input.tags,
      correct_rationale: input.correctRationale,
      reference_module: input.referenceModule,
      is_active: true,
      created_by: context.profile.id,
    })
    .select("id")
    .single();
  if (error || !data) {
    return NextResponse.json({ error: error?.message ?? "Could not create the question." }, { status: 500 });
  }

  const questionId = (data as { id: string }).id;
  const { error: optionError } = await context.supabase.from("question_options").insert(
    input.options.map((option) => ({
      question_id: questionId,
      label: option.label,
      content: option.content,
      is_correct: option.isCorrect,
      rationale: option.rationale,
    })),
  );
  if (optionError) {
    await context.supabase.from("questions").delete().eq("id", questionId);
    return NextResponse.json({ error: optionError.message }, { status: 500 });
  }

  await writeLog(context, "question.created", "questions", questionId, { stem: input.stem });
  return NextResponse.json({ id: questionId });
}
