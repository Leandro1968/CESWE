import Link from "next/link";
import { ArrowRight, CalendarClock, GaugeCircle, PenLine, Trophy } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireProfile } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatDateTime, formatPercent } from "@/lib/utils";
import type { AttemptRow, EssaySubmissionRow } from "@/lib/database.types";
import type { AttemptReport } from "@/lib/scoring/types";
import { MasteryChart } from "@/components/charts/mastery-chart";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const profile = await requireProfile();
  const supabase = createSupabaseServerClient();

  const [{ data: attemptsData }, { data: essaysData }] = await Promise.all([
    supabase
      .from("attempts")
      .select("*")
      .eq("user_id", profile.id)
      .order("started_at", { ascending: false })
      .limit(20),
    supabase
      .from("essay_submissions")
      .select("*")
      .eq("user_id", profile.id)
      .order("submitted_at", { ascending: false })
      .limit(5),
  ]);

  const attempts = (attemptsData ?? []) as AttemptRow[];
  const essays = (essaysData ?? []) as EssaySubmissionRow[];
  const submitted = attempts.filter((attempt) => attempt.status === "submitted");
  const inProgress = attempts.filter((attempt) => attempt.status === "in_progress");

  const averageScore =
    submitted.length > 0
      ? submitted.reduce((sum, attempt) => sum + Number(attempt.score_percentage ?? 0), 0) / submitted.length
      : null;
  const passRate =
    submitted.length > 0
      ? (submitted.filter((attempt) => attempt.passed).length / submitted.length) * 100
      : null;

  const domainTotals = new Map<string, { name: string; correct: number; total: number }>();
  submitted.forEach((attempt) => {
    const report = attempt.report as unknown as AttemptReport | null;
    report?.domains?.forEach((domain) => {
      const current = domainTotals.get(domain.domainId) ?? { name: domain.name, correct: 0, total: 0 };
      current.correct += domain.correct;
      current.total += domain.total;
      domainTotals.set(domain.domainId, current);
    });
  });
  const mastery = Array.from(domainTotals.values()).map((entry) => ({
    name: entry.name,
    value: entry.total > 0 ? Number(((entry.correct / entry.total) * 100).toFixed(1)) : 0,
  }));

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-ink">
            {profile.full_name ? `Welcome back, ${profile.full_name.split(" ")[0]}` : "Reviewer dashboard"}
          </h1>
          <p className="text-sm text-subtle">
            Examination time multiplier {Number(profile.exam_time_multiplier).toFixed(2)}×
            {profile.weekly_time_budget_minutes > 0
              ? ` · weekly allocation ${profile.weekly_time_budget_minutes} minutes`
              : " · no weekly cap set"}
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild>
            <Link href="/practice">
              Start a session <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/essay">
              <PenLine className="h-4 w-4" /> Essay Studio
            </Link>
          </Button>
        </div>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={<Trophy className="h-5 w-5" />}
          label="Completed attempts"
          value={submitted.length.toString()}
        />
        <StatCard
          icon={<GaugeCircle className="h-5 w-5" />}
          label="Average score"
          value={averageScore === null ? "No data yet" : formatPercent(averageScore)}
        />
        <StatCard
          icon={<Trophy className="h-5 w-5" />}
          label="Pass rate"
          value={passRate === null ? "No data yet" : formatPercent(passRate)}
        />
        <StatCard
          icon={<CalendarClock className="h-5 w-5" />}
          label="Attempts in progress"
          value={inProgress.length.toString()}
        />
      </section>

      <section className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Sub-domain mastery</CardTitle>
            <CardDescription>
              Aggregated across every submitted attempt. Domains appear once you have answered items in
              them.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {mastery.length === 0 ? (
              <EmptyState message="No submitted attempts yet. Complete a practice set or mock exam to populate this chart." />
            ) : (
              <MasteryChart data={mastery} />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent essay evaluations</CardTitle>
            <CardDescription>Rubric-scored case analyses and essays.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {essays.length === 0 ? (
              <EmptyState message="No essays submitted yet." />
            ) : (
              essays.map((essay) => (
                <div
                  key={essay.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-line/50 bg-surface/40 p-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate text-ink">{formatDateTime(essay.submitted_at)}</p>
                    <p className="text-xs text-subtle">{essay.word_count} words</p>
                  </div>
                  <Badge tone={essay.status === "graded" ? "accent" : essay.status === "failed" ? "danger" : "neutral"}>
                    {essay.status === "graded" && essay.overall_score !== null
                      ? formatPercent(Number(essay.overall_score))
                      : essay.status}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Attempt history</CardTitle>
          <CardDescription>Open a report to review rationales and the diagnostic breakdown.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {attempts.length === 0 ? (
            <div className="p-6">
              <EmptyState message="You have not started an examination yet." />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-xs uppercase tracking-wide text-subtle">
                  <tr className="border-b border-line/50">
                    <th className="px-6 py-3">Started</th>
                    <th className="px-6 py-3">Mode</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3">Score</th>
                    <th className="px-6 py-3">Rating</th>
                    <th className="px-6 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {attempts.map((attempt) => (
                    <tr key={attempt.id} className="border-b border-line/30 last:border-0">
                      <td className="px-6 py-3 text-subtle">{formatDateTime(attempt.started_at)}</td>
                      <td className="px-6 py-3 capitalize text-ink">{attempt.mode}</td>
                      <td className="px-6 py-3 capitalize text-subtle">{attempt.status.replace("_", " ")}</td>
                      <td className="px-6 py-3 text-ink">
                        {attempt.score_percentage === null
                          ? "—"
                          : formatPercent(Number(attempt.score_percentage))}
                      </td>
                      <td className="px-6 py-3">
                        {attempt.passed === null ? (
                          <span className="text-subtle">—</span>
                        ) : (
                          <Badge tone={attempt.passed ? "success" : "danger"}>
                            {attempt.passed ? "PASSED" : "FAILED"}
                          </Badge>
                        )}
                      </td>
                      <td className="px-6 py-3 text-right">
                        <Button asChild size="sm" variant="outline">
                          <Link
                            href={
                              attempt.status === "in_progress"
                                ? `/exam/${attempt.id}`
                                : `/report/${attempt.id}`
                            }
                          >
                            {attempt.status === "in_progress" ? "Resume" : "View report"}
                          </Link>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <Card>
      <CardContent className="flex items-center gap-4 p-5">
        <span className="accent-surface flex h-11 w-11 items-center justify-center rounded-xl">{icon}</span>
        <span>
          <span className="block text-xs uppercase tracking-wide text-subtle">{label}</span>
          <span className="block text-xl font-semibold text-ink">{value}</span>
        </span>
      </CardContent>
    </Card>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <p className="rounded-xl border border-dashed border-line/60 p-6 text-center text-sm text-subtle">
      {message}
    </p>
  );
}
