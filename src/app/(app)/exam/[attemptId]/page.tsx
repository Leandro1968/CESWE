import { notFound, redirect } from "next/navigation";

import { requireProfile } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AttemptRow, Difficulty } from "@/lib/database.types";
import { ExamRunner, type ExamQuestion } from "./exam-runner";

export const dynamic = "force-dynamic";

interface JoinedRow {
  question_id: string;
  position: number;
  selected_option_id: string | null;
  time_spent_ms: number;
  questions: {
    id: string;
    stem: string;
    difficulty: Difficulty;
    domains: { name: string } | null;
    question_options: { id: string; label: string; content: string }[];
  } | null;
}

export default async function ExamPage({ params }: { params: { attemptId: string } }) {
  const profile = await requireProfile(`/exam/${params.attemptId}`);
  const supabase = createSupabaseServerClient();

  const { data: attemptData } = await supabase
    .from("attempts")
    .select("*")
    .eq("id", params.attemptId)
    .maybeSingle();
  const attempt = attemptData as AttemptRow | null;
  if (!attempt || attempt.user_id !== profile.id) notFound();
  if (attempt.status !== "in_progress") redirect(`/report/${attempt.id}`);

  const { data } = await supabase
    .from("attempt_questions")
    .select(
      "question_id, position, selected_option_id, time_spent_ms, questions(id, stem, difficulty, domains(name), question_options(id, label, content))",
    )
    .eq("attempt_id", attempt.id)
    .order("position");

  const rows = (data ?? []) as unknown as JoinedRow[];
  const questions: ExamQuestion[] = rows
    .filter((row) => row.questions)
    .map((row) => ({
      id: row.question_id,
      position: row.position,
      stem: row.questions!.stem,
      difficulty: row.questions!.difficulty,
      domainName: row.questions!.domains?.name ?? "Unclassified",
      selectedOptionId: row.selected_option_id,
      timeSpentMs: row.time_spent_ms,
      options: [...row.questions!.question_options].sort((a, b) => a.label.localeCompare(b.label)),
    }));

  const endsAt = new Date(attempt.started_at).getTime() + attempt.duration_seconds * 1000;

  return (
    <ExamRunner
      attemptId={attempt.id}
      mode={attempt.mode}
      endsAtMs={endsAt}
      passingThreshold={Number(attempt.passing_threshold)}
      questions={questions}
    />
  );
}
