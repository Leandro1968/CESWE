"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import type { ProfileRow } from "@/lib/database.types";
import { formatDateTime } from "@/lib/utils";

export interface UserSummary {
  profile: ProfileRow;
  attemptsTotal: number;
  attemptsSubmitted: number;
  averageScore: number | null;
  passCount: number;
  lastActivity: string | null;
}

export function UsersTable({ users }: { users: UserSummary[] }) {
  if (users.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-line/60 p-6 text-center text-sm text-subtle">
        No accounts have been registered yet.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[960px] text-sm">
        <thead>
          <tr className="border-b border-line/60 text-left text-xs uppercase tracking-wide text-subtle">
            <th className="py-2 pr-4">Examinee</th>
            <th className="py-2 pr-4">Attempts</th>
            <th className="py-2 pr-4">Average</th>
            <th className="py-2 pr-4">Passed</th>
            <th className="py-2 pr-4">Last activity</th>
            <th className="py-2 pr-4">Time multiplier</th>
            <th className="py-2 pr-4">Weekly minutes</th>
            <th className="py-2 pr-4">Role</th>
            <th className="py-2 pr-4">Access</th>
            <th className="py-2" />
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <UserRow key={user.profile.id} user={user} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function UserRow({ user }: { user: UserSummary }) {
  const router = useRouter();
  const [multiplier, setMultiplier] = useState(String(user.profile.exam_time_multiplier));
  const [budget, setBudget] = useState(String(user.profile.weekly_time_budget_minutes));
  const [role, setRole] = useState(user.profile.role);
  const [active, setActive] = useState(user.profile.is_active);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dirty =
    multiplier !== String(user.profile.exam_time_multiplier) ||
    budget !== String(user.profile.weekly_time_budget_minutes) ||
    role !== user.profile.role ||
    active !== user.profile.is_active;

  async function save() {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/admin/users/${user.profile.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          exam_time_multiplier: Number(multiplier),
          weekly_time_budget_minutes: Number(budget),
          role,
          is_active: active,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Update failed.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <tr className="border-b border-line/40 align-middle">
      <td className="py-3 pr-4">
        <p className="text-ink">{user.profile.full_name ?? "—"}</p>
        <p className="text-xs text-subtle">{user.profile.email}</p>
        {error ? <p className="text-xs text-red-300">{error}</p> : null}
      </td>
      <td className="py-3 pr-4 text-subtle">
        {user.attemptsSubmitted}/{user.attemptsTotal}
      </td>
      <td className="py-3 pr-4 text-subtle">
        {user.averageScore === null ? "—" : `${user.averageScore}%`}
      </td>
      <td className="py-3 pr-4">
        <Badge tone={user.passCount > 0 ? "success" : "neutral"}>{user.passCount}</Badge>
      </td>
      <td className="py-3 pr-4 text-subtle">{formatDateTime(user.lastActivity)}</td>
      <td className="py-3 pr-4">
        <Input
          type="number"
          step="0.05"
          min="0.25"
          max="4"
          value={multiplier}
          onChange={(event) => setMultiplier(event.target.value)}
          className="h-9 w-24"
        />
      </td>
      <td className="py-3 pr-4">
        <Input
          type="number"
          min="0"
          step="15"
          value={budget}
          onChange={(event) => setBudget(event.target.value)}
          className="h-9 w-28"
        />
      </td>
      <td className="py-3 pr-4">
        <Select
          value={role}
          onChange={(event) => setRole(event.target.value as ProfileRow["role"])}
          className="h-9 w-28"
        >
          <option value="user">user</option>
          <option value="admin">admin</option>
        </Select>
      </td>
      <td className="py-3 pr-4">
        <label className="inline-flex items-center gap-2 text-xs text-subtle">
          <input
            type="checkbox"
            checked={active}
            onChange={(event) => setActive(event.target.checked)}
            className="h-4 w-4 accent-current"
          />
          active
        </label>
      </td>
      <td className="py-3">
        <Button size="sm" variant="ghost" onClick={save} disabled={!dirty || busy}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save
        </Button>
      </td>
    </tr>
  );
}
