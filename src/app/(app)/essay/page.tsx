import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireProfile } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { EssayPromptRow, EssaySubmissionRow, RubricConfigRow } from "@/lib/database.types";
import { rubricCriteriaSchema } from "@/lib/rubric";
import { EssayStudio } from "./essay-studio";
import { SubmissionHistory } from "./submission-history";

export const dynamic = "force-dynamic";

export default async function EssayPage() {
  const profile = await requireProfile("/essay");
  const supabase = createSupabaseServerClient();

  const [{ data: promptData }, { data: rubricData }, { data: submissionData }] = await Promise.all([
    supabase.from("essay_prompts").select("*").eq("is_active", true).order("created_at", { ascending: false }),
    supabase.from("rubric_config").select("*").eq("id", true).maybeSingle(),
    supabase
      .from("essay_submissions")
      .select("*")
      .eq("user_id", profile.id)
      .order("submitted_at", { ascending: false })
      .limit(10),
  ]);

  const prompts = (promptData ?? []) as EssayPromptRow[];
  const rubric = rubricData as RubricConfigRow | null;
  const criteria = rubric ? rubricCriteriaSchema.parse(rubric.criteria) : [];
  const submissions = (submissionData ?? []) as EssaySubmissionRow[];

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight text-ink">Essay &amp; case analysis studio</h1>
        <p className="text-sm text-subtle">
          Responses are evaluated against the {criteria.length}-point executive rubric configured by the
          administrator.
        </p>
      </header>

      {prompts.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>No prompts published</CardTitle>
            <CardDescription>
              An administrator must publish an essay or case analysis prompt before submissions can be
              graded.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <EssayStudio prompts={prompts} criteria={criteria} />
      )}

      <Card>
        <CardHeader>
          <CardTitle>Your submissions</CardTitle>
          <CardDescription>Scored against the rubric snapshot taken at submission time.</CardDescription>
        </CardHeader>
        <CardContent>
          <SubmissionHistory submissions={submissions} prompts={prompts} />
        </CardContent>
      </Card>
    </div>
  );
}
