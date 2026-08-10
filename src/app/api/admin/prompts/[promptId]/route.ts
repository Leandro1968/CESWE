import { NextResponse } from "next/server";
import { z } from "zod";

import { getAdminContext, isAdminContext, writeLog } from "@/lib/admin-guard";

export const dynamic = "force-dynamic";

const bodySchema = z.object({ isActive: z.boolean() });

export async function PATCH(request: Request, { params }: { params: { promptId: string } }) {
  const context = await getAdminContext();
  if (!isAdminContext(context)) {
    return NextResponse.json({ error: context.error }, { status: context.status });
  }

  const parsed = bodySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const { error } = await context.supabase
    .from("essay_prompts")
    .update({ is_active: parsed.data.isActive })
    .eq("id", params.promptId);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await writeLog(context, "prompt.visibility_changed", "essay_prompts", params.promptId, {
    is_active: parsed.data.isActive,
  });
  return NextResponse.json({ saved: true });
}
