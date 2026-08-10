import { NextResponse } from "next/server";
import { z } from "zod";

import { getAdminContext, isAdminContext, writeLog } from "@/lib/admin-guard";

export const dynamic = "force-dynamic";

const bodySchema = z
  .object({
    title: z.string().min(5),
    prompt: z.string().min(20),
    kind: z.enum(["essay", "case"]),
    minWords: z.number().int().min(50).max(5000),
    maxWords: z.number().int().min(100).max(10000),
  })
  .refine((value) => value.maxWords > value.minWords, {
    message: "Maximum words must exceed minimum words.",
  });

export async function POST(request: Request) {
  const context = await getAdminContext();
  if (!isAdminContext(context)) {
    return NextResponse.json({ error: context.error }, { status: context.status });
  }

  const parsed = bodySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }
  const input = parsed.data;

  const { data, error } = await context.supabase
    .from("essay_prompts")
    .insert({
      title: input.title,
      prompt: input.prompt,
      kind: input.kind,
      min_words: input.minWords,
      max_words: input.maxWords,
      is_active: true,
      created_by: context.profile.id,
    })
    .select("id")
    .single();
  if (error || !data) {
    return NextResponse.json({ error: error?.message ?? "Could not create the prompt." }, { status: 500 });
  }

  await writeLog(context, "prompt.created", "essay_prompts", (data as { id: string }).id, {
    title: input.title,
  });
  return NextResponse.json({ id: (data as { id: string }).id });
}
