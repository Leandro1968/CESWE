import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { DomainRow, QuestionOptionRow, QuestionRow } from "@/lib/database.types";
import { QuestionManager, type AdminQuestion } from "./question-manager";

export const dynamic = "force-dynamic";

export default async function AdminQuestionsPage() {
  const supabase = createSupabaseServerClient();

  const [{ data: domainData }, { data: questionData }, { data: optionData }] = await Promise.all([
    supabase.from("domains").select("*").order("sort_order"),
    supabase.from("questions").select("*").order("created_at", { ascending: false }).limit(500),
    supabase.from("question_options").select("*").order("label"),
  ]);

  const domains = (domainData ?? []) as DomainRow[];
  const questions = (questionData ?? []) as QuestionRow[];
  const options = (optionData ?? []) as QuestionOptionRow[];

  const items: AdminQuestion[] = questions.map((question) => ({
    question,
    options: options.filter((option) => option.question_id === question.id),
  }));

  return <QuestionManager domains={domains} questions={items} />;
}
