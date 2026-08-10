import { NextResponse } from "next/server";
import { z } from "zod";

import { getAdminContext, isAdminContext, writeLog } from "@/lib/admin-guard";
import { rubricCriteriaSchema } from "@/lib/rubric";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  model: z.string().min(1),
  strictness: z.number().int().min(1).max(5),
  temperature: z.number().min(0).max(1),
  systemPrompt: z.string().min(20),
  criteria: rubricCriteriaSchema,
});

export async function PATCH(request: Request) {
  const context = await getAdminContext();
  if (!isAdminContext(context)) {
    return NextResponse.json({ error: context.error }, { status: context.status });
  }

  const parsed = bodySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }
  const input = parsed.data;

  const { error } = await context.supabase
    .from("rubric_config")
    .update({
      model: input.model,
      strictness: input.strictness,
      temperature: input.temperature,
      system_prompt: input.systemPrompt,
      criteria: input.criteria,
      updated_by: context.profile.id,
      updated_at: new Date().toISOString(),
    })
    .eq("id", true);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await writeLog(context, "rubric.updated", "rubric_config", null, {
    model: input.model,
    strictness: input.strictness,
  });
  return NextResponse.json({ saved: true });
}
