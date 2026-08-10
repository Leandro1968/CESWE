import { NextResponse } from "next/server";
import { z } from "zod";

import { getAdminContext, isAdminContext, writeLog } from "@/lib/admin-guard";

export const dynamic = "force-dynamic";

const bodySchema = z
  .object({
    exam_time_multiplier: z.number().min(0.25).max(4).optional(),
    weekly_time_budget_minutes: z.number().int().min(0).max(100_000).optional(),
    is_active: z.boolean().optional(),
    role: z.enum(["user", "admin"]).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: "No changes supplied." });

export async function PATCH(request: Request, { params }: { params: { userId: string } }) {
  const context = await getAdminContext();
  if (!isAdminContext(context)) {
    return NextResponse.json({ error: context.error }, { status: context.status });
  }

  const parsed = bodySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const { data, error } = await context.supabase
    .from("profiles")
    .update(parsed.data)
    .eq("id", params.userId)
    .select("*")
    .single();
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await writeLog(context, "user.updated", "profiles", params.userId, parsed.data);
  return NextResponse.json({ profile: data });
}
