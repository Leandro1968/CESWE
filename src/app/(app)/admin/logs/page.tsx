import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ProfileRow, SystemLogRow } from "@/lib/database.types";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminLogsPage() {
  const supabase = createSupabaseServerClient();

  const [{ data: logData }, { data: profileData }] = await Promise.all([
    supabase.from("system_logs").select("*").order("created_at", { ascending: false }).limit(200),
    supabase.from("profiles").select("id, email, full_name"),
  ]);

  const logs = (logData ?? []) as SystemLogRow[];
  const profiles = (profileData ?? []) as Pick<ProfileRow, "id" | "email" | "full_name">[];
  const actorById = new Map(profiles.map((profile) => [profile.id, profile]));

  return (
    <Card>
      <CardHeader>
        <CardTitle>System logs</CardTitle>
        <CardDescription>
          Administrative actions recorded by the application, most recent first.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {logs.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line/60 p-6 text-center text-sm text-subtle">
            No administrative actions have been recorded yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-line/60 text-left text-xs uppercase tracking-wide text-subtle">
                  <th className="py-2 pr-4">When</th>
                  <th className="py-2 pr-4">Actor</th>
                  <th className="py-2 pr-4">Action</th>
                  <th className="py-2 pr-4">Entity</th>
                  <th className="py-2">Metadata</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => {
                  const actor = log.actor_id ? actorById.get(log.actor_id) : undefined;
                  return (
                    <tr key={log.id} className="border-b border-line/40 align-top">
                      <td className="py-2 pr-4 text-subtle">{formatDateTime(log.created_at)}</td>
                      <td className="py-2 pr-4 text-subtle">
                        {actor?.full_name ?? actor?.email ?? "system"}
                      </td>
                      <td className="py-2 pr-4">
                        <Badge tone="accent">{log.action}</Badge>
                      </td>
                      <td className="py-2 pr-4 text-subtle">
                        {log.entity ?? "—"}
                        {log.entity_id ? ` · ${log.entity_id.slice(0, 8)}` : ""}
                      </td>
                      <td className="py-2 font-mono text-xs text-subtle">
                        {JSON.stringify(log.metadata)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
