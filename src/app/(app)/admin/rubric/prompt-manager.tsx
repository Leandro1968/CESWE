"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import type { EssayPromptRow } from "@/lib/database.types";

export function PromptManager({ prompts }: { prompts: EssayPromptRow[] }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [prompt, setPrompt] = useState("");
  const [kind, setKind] = useState<"essay" | "case">("essay");
  const [minWords, setMinWords] = useState("300");
  const [maxWords, setMaxWords] = useState("1000");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create() {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/prompts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          prompt: prompt.trim(),
          kind,
          minWords: Number(minWords),
          maxWords: Number(maxWords),
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Could not create the prompt.");
      setTitle("");
      setPrompt("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the prompt.");
    } finally {
      setBusy(false);
    }
  }

  async function toggle(id: string, isActive: boolean) {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/admin/prompts/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive }),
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
    <Card>
      <CardHeader>
        <CardTitle>Essay &amp; case prompts</CardTitle>
        <CardDescription>
          Only active prompts appear in the candidate essay studio.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-4 md:grid-cols-4">
          <div className="space-y-1.5 md:col-span-2">
            <Label htmlFor="prompt-title">Title</Label>
            <Input id="prompt-title" value={title} onChange={(event) => setTitle(event.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="prompt-kind">Kind</Label>
            <Select
              id="prompt-kind"
              value={kind}
              onChange={(event) => setKind(event.target.value as "essay" | "case")}
            >
              <option value="essay">essay</option>
              <option value="case">case</option>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1.5">
              <Label htmlFor="min-words">Min words</Label>
              <Input
                id="min-words"
                type="number"
                value={minWords}
                onChange={(event) => setMinWords(event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="max-words">Max words</Label>
              <Input
                id="max-words"
                type="number"
                value={maxWords}
                onChange={(event) => setMaxWords(event.target.value)}
              />
            </div>
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="prompt-body">Prompt</Label>
          <Textarea
            id="prompt-body"
            rows={4}
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={create} disabled={busy}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Publish prompt
          </Button>
          {error ? <span className="text-sm text-red-300">{error}</span> : null}
        </div>

        {prompts.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line/60 p-6 text-center text-sm text-subtle">
            No prompts have been published yet.
          </p>
        ) : (
          <ul className="space-y-2">
            {prompts.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-start gap-3 rounded-xl border border-line/60 bg-surface/40 p-4"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-ink">{item.title}</p>
                  <p className="mt-1 text-xs text-subtle">{item.prompt}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Badge tone="accent">{item.kind}</Badge>
                    <Badge>
                      {item.min_words}–{item.max_words} words
                    </Badge>
                    {item.is_active ? null : <Badge tone="warning">hidden</Badge>}
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  onClick={() => toggle(item.id, !item.is_active)}
                >
                  {item.is_active ? "Hide" : "Publish"}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
