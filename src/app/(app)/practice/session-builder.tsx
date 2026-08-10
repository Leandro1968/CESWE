"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Play } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface DomainOption {
  id: string;
  name: string;
  description: string | null;
  availableQuestions: number;
}

export function SessionBuilder({ domains }: { domains: DomainOption[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>(
    domains.filter((domain) => domain.availableQuestions > 0).map((domain) => domain.id),
  );
  const [mode, setMode] = useState<"practice" | "mock">("practice");
  const [questionCount, setQuestionCount] = useState(20);
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [passingThreshold, setPassingThreshold] = useState(80);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const available = useMemo(
    () =>
      domains
        .filter((domain) => selected.includes(domain.id))
        .reduce((sum, domain) => sum + domain.availableQuestions, 0),
    [domains, selected],
  );

  function toggle(id: string) {
    setSelected((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    );
  }

  async function start() {
    setError(null);
    setBusy(true);
    try {
      const response = await fetch("/api/attempts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          domainIds: selected,
          questionCount,
          durationMinutes,
          passingThreshold,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Could not start the session.");
      router.push(`/exam/${payload.attemptId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start the session.");
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {domains.map((domain) => {
          const active = selected.includes(domain.id);
          const disabled = domain.availableQuestions === 0;
          return (
            <button
              key={domain.id}
              type="button"
              disabled={disabled}
              onClick={() => toggle(domain.id)}
              className={cn(
                "rounded-xl border p-4 text-left transition",
                active ? "border-accent/70 bg-accent/10" : "border-line/60 bg-surface/40 hover:bg-elevated/60",
                disabled && "cursor-not-allowed opacity-50",
              )}
            >
              <span className="block text-sm font-medium text-ink">{domain.name}</span>
              {domain.description ? (
                <span className="mt-1 block text-xs text-subtle">{domain.description}</span>
              ) : null}
              <span className="mt-2 block text-xs text-subtle">
                {domain.availableQuestions} question{domain.availableQuestions === 1 ? "" : "s"} available
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5">
          <Label htmlFor="mode">Mode</Label>
          <Select id="mode" value={mode} onChange={(event) => setMode(event.target.value as "practice" | "mock")}>
            <option value="practice">Practice (immediate rationales)</option>
            <option value="mock">Mock exam (rationales after submission)</option>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="count">Questions</Label>
          <Input
            id="count"
            type="number"
            min={1}
            max={Math.max(1, available)}
            value={questionCount}
            onChange={(event) => setQuestionCount(Number(event.target.value))}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="duration">Duration (minutes)</Label>
          <Input
            id="duration"
            type="number"
            min={1}
            max={360}
            value={durationMinutes}
            onChange={(event) => setDurationMinutes(Number(event.target.value))}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="threshold">Passing benchmark (%)</Label>
          <Input
            id="threshold"
            type="number"
            min={1}
            max={100}
            value={passingThreshold}
            onChange={(event) => setPassingThreshold(Number(event.target.value))}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={start} disabled={busy || selected.length === 0 || available === 0}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
          Start session
        </Button>
        <span className="text-xs text-subtle">
          {available} question{available === 1 ? "" : "s"} in the selected pool
          {questionCount > available ? ` — the session will use all ${available}.` : ""}
        </span>
      </div>

      {error ? <p className="text-sm text-red-300">{error}</p> : null}
    </div>
  );
}
