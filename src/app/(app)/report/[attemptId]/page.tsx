import { notFound, redirect } from "next/navigation";

import { requireProfile } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AttemptRow, Difficulty } from "@/lib/database.types";
import type { AttemptReport } from "@/lib/scoring/types";
import { ReportView, type ReviewItem } from "./report-view";

export const dynamic = "force-dynamic";

interface JoinedRow {
  question_id: string;
  position: number;
  selected_option_id: string | null;
  is_correct: boolean | null;
  time_spent_ms: number;
  questions: {
    stem: string;
    difficulty: Difficulty;
    correct_rationale: string;
    legal_citations: string[];
    reference_module: string | null;
    domains: { name: string } | null;
    question_options: { id: string; label: string; content: string; is_correct: boolean; rationale: string }[];
  } | null;
}

export default async function ReportPage({ params }: { params: { attemptId: string } }) {
  const profile = await requireProfile(`/report/${params.attemptId}`);
  const supabase = createSupabaseServerClient();

  const { data: attemptData } = await supabase
    .from("attempts")
    .select("*")
    .eq("id", params.attemptId)
    .maybeSingle();
  const attempt = attemptData as AttemptRow | null;
  if (!attempt) notFound();
  if (attempt.user_id !== profile.id && profile.role !== "admin") notFound();
  if (attempt.status === "in_progress") redirect(`/exam/${attempt.id}`);

  const report = attempt.report as unknown as AttemptReport | null;
  if (!report) notFound();

  const { data } = await supabase
    .from("attempt_questions")
    .select(
      "question_id, position, selected_option_id, is_correct, time_spent_ms, questions(stem, difficulty, correct_rationale, legal_citations, reference_module, domains(name), question_options(id, label, content, is_correct, rationale))",
    )
    .eq("attempt_id", attempt.id)
    .order("position");

  const rows = (data ?? []) as unknown as JoinedRow[];
  const items: ReviewItem[] = rows
    .filter((row) => row.questions)
    .map((row) => ({
      position: row.position,
      stem: row.questions!.stem,
      difficulty: row.questions!.difficulty,
      domainName: row.questions!.domains?.name ?? "Unclassified",
      correctRationale: row.questions!.correct_rationale,
      legalCitations: row.questions!.legal_citations,
      referenceModule: row.questions!.reference_module,
      selectedOptionId: row.selected_option_id,
      isCorrect: row.is_correct === true,
      timeSpentMs: row.time_spent_ms,
      options: [...row.questions!.question_options].sort((a, b) => a.label.localeCompare(b.label)),
    }));

  return (
    <ReportView
      attemptId={attempt.id}
      candidateName={profile.full_name ?? profile.email}
      startedAt={attempt.started_at}
      submittedAt={attempt.submitted_at}
      mode={attempt.mode}
      report={report}
      items={items}
    />
  );
}
