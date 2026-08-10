import type { SupabaseClient } from "@supabase/supabase-js";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Database, Json, ProfileRow } from "@/lib/database.types";

export interface AdminContext {
  supabase: SupabaseClient<Database>;
  profile: ProfileRow;
}

export async function getAdminContext(): Promise<AdminContext | { error: string; status: number }> {
  const supabase = createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated.", status: 401 };

  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  const profile = data as ProfileRow | null;
  if (!profile || profile.role !== "admin") {
    return { error: "Administrator role required.", status: 403 };
  }
  return { supabase, profile };
}

export function isAdminContext(value: AdminContext | { error: string; status: number }): value is AdminContext {
  return "supabase" in value;
}

export async function writeLog(
  context: AdminContext,
  action: string,
  entity: string,
  entityId: string | null,
  metadata: Record<string, Json> = {},
) {
  await context.supabase.from("system_logs").insert({
    actor_id: context.profile.id,
    action,
    entity,
    entity_id: entityId,
    metadata,
  });
}
