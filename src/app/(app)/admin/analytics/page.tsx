import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AttemptRow, ProfileRow } from "@/lib/database.types";
import type { AttemptReport } from "@/lib/scoring/types";
import { AnalyticsView, type CandidateRecord, type DomainFailure } from "./analytics-view";

export const dynamic = "force-dynamic";

export default async function AdminAnalyticsPage() {
  const supabase = createSupabaseServerClient();

  const [{ data: attemptData }, { data: profileData }] = await Promise.all([
    supabase.from("attempts").select("*").eq("status", "submitted").order("submitted_at", { ascending: false }),
    supabase.from("profiles").select("*"),
  ]);

  const attempts = (attemptData ?? []) as AttemptRow[];
  const profiles = (profileData ?? []) as ProfileRow[];
  const profileById = new Map(profiles.map((profile) => [profile.id, profile]));

  const scores = attempts
    .map((attempt) => attempt.score_percentage)
    .filter((score): score is number => score !== null)
    .map(Number);
  const averageScore = scores.length
    ? Math.round((scores.reduce((sum, score) => sum + score, 0) / scores.length) * 10) / 10
    : null;
  const passed = attempts.filter((attempt) => attempt.passed === true).length;

  const failureTotals = new Map<string, { correct: number; total: number }>();
  for (const attempt of attempts) {
    const report = attempt.report as AttemptReport | null;
    if (!report) continue;
    for (const domain of report.domains) {
      const entry = failureTotals.get(domain.name) ?? { correct: 0, total: 0 };
      entry.correct += domain.correct;
      entry.total += domain.total;
      failureTotals.set(domain.name, entry);
    }
  }
  const domainFailures: DomainFailure[] = Array.from(failureTotals.entries())
    .map(([domainName, entry]) => ({
      domainName,
      accuracy: entry.total ? Math.round((entry.correct / entry.total) * 1000) / 10 : 0,
      items: entry.total,
    }))
    .sort((a, b) => a.accuracy - b.accuracy);

  const records: CandidateRecord[] = attempts.slice(0, 200).map((attempt) => {
    const profile = profileById.get(attempt.user_id);
    return {
      attemptId: attempt.id,
      candidate: profile?.full_name ?? profile?.email ?? attempt.user_id,
      email: profile?.email ?? "",
      mode: attempt.mode,
      score: attempt.score_percentage === null ? null : Number(attempt.score_percentage),
      threshold: Number(attempt.passing_threshold),
      passed: attempt.passed,
      submittedAt: attempt.submitted_at,
    };
  });

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Submitted attempts" value={String(attempts.length)} />
        <Stat label="Registered examinees" value={String(profiles.length)} />
        <Stat label="Average score" value={averageScore === null ? "—" : `${averageScore}%`} />
        <Stat
          label="Pass ratio"
          value={attempts.length ? `${Math.round((passed / attempts.length) * 1000) / 10}%` : "—"}
        />
      </div>

      <AnalyticsView domainFailures={domainFailures} records={records} />
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-2xl">{value}</CardTitle>
      </CardHeader>
      <CardContent className="pt-0" />
    </Card>
  );
}
