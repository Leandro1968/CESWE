import { redirect } from "next/navigation";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import type { ProfileRow } from "@/lib/database.types";

/** Returns the signed-in profile, or null when Supabase is not configured yet. */
export async function getOptionalProfile(): Promise<ProfileRow | null> {
  if (!isSupabaseConfigured) return null;
  return getCurrentProfile();
}

export async function getCurrentProfile(): Promise<ProfileRow | null> {
  const supabase = createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  return (data as ProfileRow | null) ?? null;
}

export async function requireProfile(nextPath = "/dashboard"): Promise<ProfileRow> {
  const profile = await getCurrentProfile();
  if (!profile) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }
  return profile;
}

export async function requireAdmin(): Promise<ProfileRow> {
  const profile = await requireProfile("/admin");
  if (profile.role !== "admin") {
    redirect("/dashboard");
  }
  return profile;
}
