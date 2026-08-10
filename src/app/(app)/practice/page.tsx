import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireProfile } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { DomainRow } from "@/lib/database.types";
import { SessionBuilder, type DomainOption } from "./session-builder";

export const dynamic = "force-dynamic";

export default async function PracticePage() {
  const profile = await requireProfile("/practice");
  const supabase = createSupabaseServerClient();

  const [{ data: domainData }, { data: questionData }] = await Promise.all([
    supabase.from("domains").select("*").order("sort_order"),
    supabase.from("questions").select("domain_id").eq("is_active", true),
  ]);

  const domains = (domainData ?? []) as DomainRow[];
  const counts = new Map<string, number>();
  ((questionData ?? []) as { domain_id: string }[]).forEach((row) => {
    counts.set(row.domain_id, (counts.get(row.domain_id) ?? 0) + 1);
  });

  const options: DomainOption[] = domains.map((domain) => ({
    id: domain.id,
    name: domain.name,
    description: domain.description,
    availableQuestions: counts.get(domain.id) ?? 0,
  }));

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight text-ink">Practice &amp; mock exams</h1>
        <p className="text-sm text-subtle">
          Practice mode reveals the full rationale for every option immediately after you answer. Mock
          mode withholds rationales until the paper is submitted.
        </p>
      </header>

      {options.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>No sub-domains configured</CardTitle>
            <CardDescription>
              An administrator must create sub-domains and upload questions before sessions can start.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Build your session</CardTitle>
            <CardDescription>
              Your allocated time multiplier ({Number(profile.exam_time_multiplier).toFixed(2)}×) is
              applied automatically to the duration you choose.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <SessionBuilder domains={options} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
