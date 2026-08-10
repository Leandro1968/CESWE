import { NextResponse } from "next/server";

import { buildAttemptReport } from "@/lib/scoring/engine";
import type { ScoredResponse } from "@/lib/scoring/types";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AttemptRow, Difficulty, Json } from "@/lib/database.types";

export const dynamic = "force-dynamic";

interface JoinedAttemptQuestion {
  question_id: string;
  selected_option_id: string | null;
  is_correct: boolean | null;
  time_spent_ms: number;
  questions: {
    id: string;
    difficulty: Difficulty;
    tags: string[];
    legal_citations: string[];
    reference_module: string | null;
    domains: { id: string; code: string; name: string } | null;
  } | null;
}

export async function POST(_request: Request, { params }: { params: { attemptId: string } }) {
  const supabase = createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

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
    return NextResponse.json({ attemptId: attempt.id, alreadySubmitted: true });
  }

  const { data, error } = await supabase
    .from("attempt_questions")
    .select(
      "question_id, selected_option_id, is_correct, time_spent_ms, questions(id, difficulty, tags, legal_citations, reference_module, domains(id, code, name))",
    )
    .eq("attempt_id", params.attemptId)
    .order("position");
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const rows = (data ?? []) as unknown as JoinedAttemptQuestion[];
  const responses: ScoredResponse[] = rows.map((row) => ({
    questionId: row.question_id,
    domainId: row.questions?.domains?.id ?? "unknown",
    domainCode: row.questions?.domains?.code ?? "unknown",
    domainName: row.questions?.domains?.name ?? "Unclassified",
    difficulty: row.questions?.difficulty ?? "moderate",
    tags: row.questions?.tags ?? [],
    legalCitations: row.questions?.legal_citations ?? [],
    referenceModule: row.questions?.reference_module ?? null,
    answered: Boolean(row.selected_option_id),
    isCorrect: row.is_correct === true,
    timeSpentMs: row.time_spent_ms,
  }));

  const timeUsedSeconds = Math.min(
    attempt.duration_seconds,
    Math.round((Date.now() - new Date(attempt.started_at).getTime()) / 1000),
  );

  const report = buildAttemptReport({
    responses,
    passingThreshold: Number(attempt.passing_threshold),
    timeAllowedSeconds: attempt.duration_seconds,
    timeUsedSeconds,
  });

  const { error: updateError } = await supabase
    .from("attempts")
    .update({
      status: "submitted",
      submitted_at: new Date().toISOString(),
      score_percentage: report.scorePercentage,
      passed: report.passed,
      report: report as unknown as Json,
    })
    .eq("id", attempt.id);
  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 });
  }

  return NextResponse.json({ attemptId: attempt.id, report });
}
