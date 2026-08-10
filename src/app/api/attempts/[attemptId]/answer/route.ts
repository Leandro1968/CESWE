import { NextResponse } from "next/server";
import { z } from "zod";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AttemptRow, QuestionOptionRow } from "@/lib/database.types";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  questionId: z.string().uuid(),
  optionId: z.string().uuid().nullable(),
  timeSpentMs: z.number().int().min(0).max(24 * 60 * 60 * 1000),
});

export async function POST(request: Request, { params }: { params: { attemptId: string } }) {
  const supabase = createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  const parsed = bodySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }
  const { questionId, optionId, timeSpentMs } = parsed.data;

  const { data: attemptData } = await supabase
    .from("attempts")
    .select("*")
    .eq("id", params.attemptId)
    .maybeSingle();
  const attempt = attemptData as AttemptRow | null;
  if (!attempt || attempt.user_id !== user.id) {
    return NextResponse.json({ error: "Attempt not found." }, { status: 404 });
  }
  if (attempt.status !== "in_progress") {
    return NextResponse.json({ error: "This attempt has already been submitted." }, { status: 409 });
  }

  let isCorrect: boolean | null = null;
  if (optionId) {
    const { data: optionData } = await supabase
      .from("question_options")
      .select("id, question_id, is_correct")
      .eq("id", optionId)
      .maybeSingle();
    const option = optionData as Pick<QuestionOptionRow, "id" | "question_id" | "is_correct"> | null;
    if (!option || option.question_id !== questionId) {
      return NextResponse.json({ error: "Option does not belong to the question." }, { status: 400 });
    }
    isCorrect = option.is_correct;
  }

  const { error } = await supabase
    .from("attempt_questions")
    .update({
      selected_option_id: optionId,
      is_correct: isCorrect,
      time_spent_ms: timeSpentMs,
      answered_at: optionId ? new Date().toISOString() : null,
    })
    .eq("attempt_id", params.attemptId)
    .eq("question_id", questionId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (attempt.mode === "practice" && optionId) {
    const { data: optionRows } = await supabase
      .from("question_options")
      .select("id, label, content, is_correct, rationale, question_id")
      .eq("question_id", questionId)
      .order("label");
    const { data: questionRow } = await supabase
      .from("questions")
      .select("correct_rationale, legal_citations, reference_module")
      .eq("id", questionId)
      .maybeSingle();
    return NextResponse.json({ isCorrect, options: optionRows ?? [], question: questionRow });
  }

  return NextResponse.json({ saved: true });
}
