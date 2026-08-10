"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";
import type { RubricConfigRow } from "@/lib/database.types";
import { STRICTNESS_GUIDANCE, type RubricCriterion } from "@/lib/rubric";

export function RubricTuner({
  rubric,
  criteria: initialCriteria,
  aiConfigured,
}: {
  rubric: RubricConfigRow;
  criteria: RubricCriterion[];
  aiConfigured: boolean;
}) {
  const router = useRouter();
  const [model, setModel] = useState(rubric.model);
  const [strictness, setStrictness] = useState(rubric.strictness);
  const [temperature, setTemperature] = useState(String(rubric.temperature));
  const [systemPrompt, setSystemPrompt] = useState(rubric.system_prompt);
  const [criteria, setCriteria] = useState(initialCriteria);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const totalWeight = criteria.reduce((sum, criterion) => sum + criterion.weight, 0);

  async function save() {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/rubric", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          strictness,
          temperature: Number(temperature),
          systemPrompt,
          criteria,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Save failed.");
      setMessage("Rubric configuration saved.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>AI rubric tuner</CardTitle>
        <CardDescription>
          Controls the model, strictness, temperature, system prompt and weighted criteria used to grade every
          essay and case analysis.
          {aiConfigured
            ? ""
            : " OPENAI_API_KEY is not set on this deployment, so grading requests will be rejected until it is configured."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="model">Model</Label>
            <Input id="model" value={model} onChange={(event) => setModel(event.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="strictness">Strictness ({strictness}/5)</Label>
            <input
              id="strictness"
              type="range"
              min={1}
              max={5}
              step={1}
              value={strictness}
              onChange={(event) => setStrictness(Number(event.target.value))}
              className="w-full accent-current"
            />
            <p className="text-xs text-subtle">{STRICTNESS_GUIDANCE[strictness]}</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="temperature">Temperature</Label>
            <Input
              id="temperature"
              type="number"
              min="0"
              max="1"
              step="0.05"
              value={temperature}
              onChange={(event) => setTemperature(event.target.value)}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="system-prompt">System prompt</Label>
          <Textarea
            id="system-prompt"
            rows={5}
            value={systemPrompt}
            onChange={(event) => setSystemPrompt(event.target.value)}
          />
        </div>

        <div className="space-y-3">
          <p className="text-xs uppercase tracking-wide text-subtle">
            Criteria — total weight {totalWeight}
          </p>
          {criteria.map((criterion, index) => (
            <div key={criterion.key} className="rounded-xl border border-line/60 bg-surface/40 p-4">
              <div className="grid gap-3 md:grid-cols-[1fr_1fr_120px]">
                <div className="space-y-1.5">
                  <Label>Key</Label>
                  <Input value={criterion.key} readOnly className="opacity-70" />
                </div>
                <div className="space-y-1.5">
                  <Label>Label</Label>
                  <Input
                    value={criterion.label}
                    onChange={(event) => update(index, { label: event.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Weight</Label>
                  <Input
                    type="number"
                    min="1"
                    max="100"
                    value={criterion.weight}
                    onChange={(event) => update(index, { weight: Number(event.target.value) })}
                  />
                </div>
              </div>
              <div className="mt-3 space-y-1.5">
                <Label>Descriptor</Label>
                <Textarea
                  rows={2}
                  value={criterion.descriptor}
                  onChange={(event) => update(index, { descriptor: event.target.value })}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={save} disabled={busy}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Save rubric
          </Button>
          {message ? <span className="text-sm text-subtle">{message}</span> : null}
          {error ? <span className="text-sm text-red-300">{error}</span> : null}
        </div>
      </CardContent>
    </Card>
  );

  function update(index: number, patch: Partial<RubricCriterion>) {
    setCriteria((current) =>
      current.map((criterion, entryIndex) =>
        entryIndex === index ? { ...criterion, ...patch } : criterion,
      ),
    );
  }
}
