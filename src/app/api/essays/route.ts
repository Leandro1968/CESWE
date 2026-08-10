import { NextResponse } from "next/server";
import { generateObject } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import { z } from "zod";

import {
  STRICTNESS_GUIDANCE,
  essayEvaluationSchema,
  rubricCriteriaSchema,
  weightedOverall,
} from "@/lib/rubric";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { EssayPromptRow, Json, RubricConfigRow } from "@/lib/database.types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const bodySchema = z.object({
  promptId: z.string().uuid(),
  contentHtml: z.string().min(1),
  contentText: z.string().min(1),
  wordCount: z.number().int().min(1),
});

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
  const { promptId, contentHtml, contentText, wordCount } = parsed.data;

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "OPENAI_API_KEY is not configured on the server, so AI evaluation is unavailable." },
      { status: 503 },
    );
  }

  const [{ data: promptData }, { data: rubricData }] = await Promise.all([
    supabase.from("essay_prompts").select("*").eq("id", promptId).maybeSingle(),
    supabase.from("rubric_config").select("*").eq("id", true).maybeSingle(),
  ]);

  const prompt = promptData as EssayPromptRow | null;
  const rubric = rubricData as RubricConfigRow | null;
  if (!prompt) {
    return NextResponse.json({ error: "Prompt not found." }, { status: 404 });
  }
  if (!rubric) {
    return NextResponse.json({ error: "Rubric configuration is missing." }, { status: 500 });
  }

  const criteria = rubricCriteriaSchema.parse(rubric.criteria);

  const { data: submissionData, error: insertError } = await supabase
    .from("essay_submissions")
    .insert({
      user_id: user.id,
      prompt_id: promptId,
      content_html: contentHtml,
      content_text: contentText,
      word_count: wordCount,
      status: "submitted",
      model: rubric.model,
      rubric_snapshot: rubric.criteria,
      scores: null,
      overall_score: null,
      feedback: null,
      error: null,
    })
    .select("id")
    .single();
  if (insertError || !submissionData) {
    return NextResponse.json({ error: insertError?.message ?? "Could not save the submission." }, { status: 500 });
  }
  const submissionId = (submissionData as { id: string }).id;

  const openai = createOpenAI({ apiKey });
  const rubricText = criteria
    .map(
      (criterion) =>
        `- ${criterion.key} (${criterion.label}, weight ${criterion.weight}): ${criterion.descriptor}`,
    )
    .join("\n");

  try {
    const { object } = await generateObject({
      model: openai(rubric.model),
      schema: essayEvaluationSchema,
      temperature: Number(rubric.temperature),
      system: `${rubric.system_prompt}\n\nStrictness level ${rubric.strictness}/5. ${
        STRICTNESS_GUIDANCE[rubric.strictness] ?? ""
      }`,
      prompt: [
        `EXAMINATION PROMPT (${prompt.kind}): ${prompt.title}`,
        prompt.prompt,
        "",
        "RUBRIC CRITERIA (score each out of 100):",
        rubricText,
        "",
        `CANDIDATE RESPONSE (${wordCount} words):`,
        contentText,
      ].join("\n"),
    });

    const overall = weightedOverall(object, criteria);

    const { error: updateError } = await supabase
      .from("essay_submissions")
      .update({
        status: "graded",
        scores: object as unknown as Json,
        overall_score: overall,
        feedback: object.overallFeedback,
        graded_at: new Date().toISOString(),
      })
      .eq("id", submissionId);
    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    return NextResponse.json({ submissionId, overall, evaluation: object, criteria });
  } catch (error) {
    const message = error instanceof Error ? error.message : "AI evaluation failed.";
    await supabase
      .from("essay_submissions")
      .update({ status: "failed", error: message })
      .eq("id", submissionId);
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
