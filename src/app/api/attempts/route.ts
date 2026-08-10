import { NextResponse } from "next/server";
import { z } from "zod";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AttemptQuestionRow, ProfileRow, QuestionRow } from "@/lib/database.types";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  mode: z.enum(["practice", "mock"]),
  domainIds: z.array(z.string().uuid()).min(1),
  questionCount: z.number().int().min(1).max(200),
  durationMinutes: z.number().int().min(1).max(360),
  passingThreshold: z.number().min(1).max(100).default(80),
});

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export async function POST(request: Request) {
  const supabase = createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  const parsed = bodySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }
  const { mode, domainIds, questionCount, durationMinutes, passingThreshold } = parsed.data;

  const { data: profileData, error: profileError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();
  if (profileError || !profileData) {
    return NextResponse.json({ error: "Profile not found." }, { status: 400 });
  }
  const profile = profileData as ProfileRow;
  if (!profile.is_active) {
    return NextResponse.json(
      { error: "Your account has been deactivated by the administrator." },
      { status: 403 },
    );
  }

  const allowedSeconds = Math.round(durationMinutes * 60 * Number(profile.exam_time_multiplier));

  if (profile.weekly_time_budget_minutes > 0) {
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const { data: recent } = await supabase
      .from("attempts")
      .select("duration_seconds")
      .eq("user_id", user.id)
      .gte("started_at", weekAgo);
    const usedMinutes = (recent ?? []).reduce(
      (sum, row) => sum + (row as { duration_seconds: number }).duration_seconds / 60,
      0,
    );
    if (usedMinutes + allowedSeconds / 60 > profile.weekly_time_budget_minutes) {
      return NextResponse.json(
        {
          error: `Weekly examination time allocation exhausted (${profile.weekly_time_budget_minutes} minutes). Contact the administrator to extend it.`,
        },
        { status: 403 },
      );
    }
  }

  const { data: questionData, error: questionError } = await supabase
    .from("questions")
    .select("id, domain_id")
    .in("domain_id", domainIds)
    .eq("is_active", true);
  if (questionError) {
    return NextResponse.json({ error: questionError.message }, { status: 500 });
  }

  const pool = (questionData ?? []) as Pick<QuestionRow, "id" | "domain_id">[];
  if (pool.length === 0) {
    return NextResponse.json(
      { error: "No active questions exist for the selected sub-domains yet." },
      { status: 400 },
    );
  }

  const selected = shuffle(pool).slice(0, Math.min(questionCount, pool.length));

  const { data: attemptData, error: attemptError } = await supabase
    .from("attempts")
    .insert({
      user_id: user.id,
      config_id: null,
      mode,
      duration_seconds: allowedSeconds,
      passing_threshold: passingThreshold,
    })
    .select("id")
    .single();
  if (attemptError || !attemptData) {
    return NextResponse.json({ error: attemptError?.message ?? "Could not start attempt." }, { status: 500 });
  }

  const attemptId = (attemptData as { id: string }).id;
  const rows: Pick<AttemptQuestionRow, "attempt_id" | "question_id" | "position">[] = selected.map(
    (question, index) => ({
      attempt_id: attemptId,
      question_id: question.id,
      position: index + 1,
    }),
  );

  const { error: insertError } = await supabase.from("attempt_questions").insert(rows);
  if (insertError) {
    await supabase.from("attempts").delete().eq("id", attemptId);
    return NextResponse.json({ error: insertError.message }, { status: 500 });
  }

  return NextResponse.json({ attemptId, questionCount: rows.length, durationSeconds: allowedSeconds });
}
