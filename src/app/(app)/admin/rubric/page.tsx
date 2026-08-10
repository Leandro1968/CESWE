import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { EssayPromptRow, RubricConfigRow } from "@/lib/database.types";
import { rubricCriteriaSchema } from "@/lib/rubric";
import { RubricTuner } from "./rubric-tuner";
import { PromptManager } from "./prompt-manager";

export const dynamic = "force-dynamic";

export default async function AdminRubricPage() {
  const supabase = createSupabaseServerClient();

  const [{ data: rubricData }, { data: promptData }] = await Promise.all([
    supabase.from("rubric_config").select("*").eq("id", true).maybeSingle(),
    supabase.from("essay_prompts").select("*").order("created_at", { ascending: false }),
  ]);

  const rubric = rubricData as RubricConfigRow | null;
  const prompts = (promptData ?? []) as EssayPromptRow[];

  if (!rubric) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Rubric configuration missing</CardTitle>
          <CardDescription>
            Run the database migrations to create the rubric_config row before tuning the AI rater.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <RubricTuner
        rubric={rubric}
        criteria={rubricCriteriaSchema.parse(rubric.criteria)}
        aiConfigured={Boolean(process.env.OPENAI_API_KEY)}
      />
      <PromptManager prompts={prompts} />
    </div>
  );
}
