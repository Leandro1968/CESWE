import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AttemptRow, ProfileRow } from "@/lib/database.types";
import { UsersTable, type UserSummary } from "./users-table";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const supabase = createSupabaseServerClient();

  const [{ data: profileData }, { data: attemptData }] = await Promise.all([
    supabase.from("profiles").select("*").order("created_at", { ascending: false }),
    supabase.from("attempts").select("user_id, status, score_percentage, passed, submitted_at"),
  ]);

  const profiles = (profileData ?? []) as ProfileRow[];
  const attempts = (attemptData ?? []) as Pick<
    AttemptRow,
    "user_id" | "status" | "score_percentage" | "passed" | "submitted_at"
  >[];

  const users: UserSummary[] = profiles.map((profile) => {
    const own = attempts.filter((attempt) => attempt.user_id === profile.id);
    const submitted = own.filter((attempt) => attempt.status === "submitted");
    const scores = submitted
      .map((attempt) => attempt.score_percentage)
      .filter((score): score is number => score !== null);
    const lastSubmitted = submitted
      .map((attempt) => attempt.submitted_at)
      .filter((value): value is string => Boolean(value))
      .sort()
      .at(-1);

    return {
      profile,
      attemptsTotal: own.length,
      attemptsSubmitted: submitted.length,
      averageScore: scores.length
        ? Math.round((scores.reduce((sum, score) => sum + Number(score), 0) / scores.length) * 10) / 10
        : null,
      passCount: submitted.filter((attempt) => attempt.passed === true).length,
      lastActivity: lastSubmitted ?? null,
    };
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Registered examinees</CardTitle>
        <CardDescription>
          Adjust exam time multipliers, weekly practice budgets, access status and roles. Changes take effect
          on the next attempt a candidate starts.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <UsersTable users={users} />
      </CardContent>
    </Card>
  );
}
