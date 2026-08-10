"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Papa from "papaparse";
import { Loader2, Plus, Trash2, Upload } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import type { DomainRow, QuestionOptionRow, QuestionRow } from "@/lib/database.types";
import { cn } from "@/lib/utils";

export interface AdminQuestion {
  question: QuestionRow;
  options: QuestionOptionRow[];
}

interface DraftOption {
  label: string;
  content: string;
  isCorrect: boolean;
  rationale: string;
}

interface Draft {
  id: string | null;
  domainId: string;
  stem: string;
  difficulty: "easy" | "moderate" | "hard";
  legalCitations: string;
  tags: string;
  correctRationale: string;
  referenceModule: string;
  options: DraftOption[];
}

function emptyDraft(domainId: string): Draft {
  return {
    id: null,
    domainId,
    stem: "",
    difficulty: "moderate",
    legalCitations: "",
    tags: "",
    correctRationale: "",
    referenceModule: "",
    options: ["A", "B", "C", "D"].map((label) => ({
      label,
      content: "",
      isCorrect: label === "A",
      rationale: "",
    })),
  };
}

const CSV_COLUMNS = [
  "domainCode",
  "stem",
  "difficulty",
  "legalCitations",
  "tags",
  "referenceModule",
  "correctRationale",
  "correctLabel",
  "optionA",
  "rationaleA",
  "optionB",
  "rationaleB",
  "optionC",
  "rationaleC",
  "optionD",
  "rationaleD",
];

export function QuestionManager({
  domains,
  questions,
}: {
  domains: DomainRow[];
  questions: AdminQuestion[];
}) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft>(() => emptyDraft(domains[0]?.id ?? ""));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filterDomain, setFilterDomain] = useState("all");
  const [search, setSearch] = useState("");

  const domainName = useMemo(
    () => new Map(domains.map((domain) => [domain.id, domain.name])),
    [domains],
  );

  const visible = questions.filter((item) => {
    if (filterDomain !== "all" && item.question.domain_id !== filterDomain) return false;
    if (search && !item.question.stem.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  function loadForEdit(item: AdminQuestion) {
    setDraft({
      id: item.question.id,
      domainId: item.question.domain_id,
      stem: item.question.stem,
      difficulty: item.question.difficulty,
      legalCitations: item.question.legal_citations.join("; "),
      tags: item.question.tags.join("; "),
      correctRationale: item.question.correct_rationale,
      referenceModule: item.question.reference_module ?? "",
      options: item.options.map((option) => ({
        label: option.label,
        content: option.content,
        isCorrect: option.is_correct,
        rationale: option.rationale,
      })),
    });
    setMessage(null);
    setError(null);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveDraft() {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const body = {
        domainId: draft.domainId,
        stem: draft.stem.trim(),
        difficulty: draft.difficulty,
        legalCitations: splitList(draft.legalCitations),
        tags: splitList(draft.tags),
        correctRationale: draft.correctRationale.trim(),
        referenceModule: draft.referenceModule.trim() || null,
        options: draft.options.map((option) => ({
          label: option.label.trim(),
          content: option.content.trim(),
          isCorrect: option.isCorrect,
          rationale: option.rationale.trim(),
        })),
      };
      const response = await fetch(
        draft.id ? `/api/admin/questions/${draft.id}` : "/api/admin/questions",
        {
          method: draft.id ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
      );
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Save failed.");
      setMessage(draft.id ? "Question updated." : "Question created.");
      setDraft(emptyDraft(domains[0]?.id ?? ""));
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/admin/questions/${id}`, { method: "DELETE" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Delete failed.");
      setMessage(payload.retired ? "Question retired (already used in attempts)." : "Question deleted.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setBusy(false);
    }
  }

  async function upload(file: File) {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const text = await file.text();
      const rows = file.name.endsWith(".json") ? parseJson(text) : parseCsv(text);
      const response = await fetch("/api/admin/questions/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Upload failed.");
      const failed = (payload.errors ?? []) as { row: number; message: string }[];
      setMessage(
        `Imported ${payload.inserted} question(s).` +
          (failed.length
            ? ` ${failed.length} row(s) rejected: ${failed
                .slice(0, 5)
                .map((entry) => `row ${entry.row}: ${entry.message}`)
                .join("; ")}`
            : ""),
      );
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  if (domains.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>No sub-domains configured</CardTitle>
          <CardDescription>
            Run the database migrations so the CESWE sub-domain taxonomy exists before adding questions.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{draft.id ? "Edit question" : "Add question"}</CardTitle>
          <CardDescription>
            Every option requires its own rationale: the correct option needs its legal or theoretical basis,
            and each distractor needs the reason it fails.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="domain">Sub-domain</Label>
              <Select
                id="domain"
                value={draft.domainId}
                onChange={(event) => setDraft({ ...draft, domainId: event.target.value })}
              >
                {domains.map((domain) => (
                  <option key={domain.id} value={domain.id}>
                    {domain.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="difficulty">Difficulty</Label>
              <Select
                id="difficulty"
                value={draft.difficulty}
                onChange={(event) =>
                  setDraft({ ...draft, difficulty: event.target.value as Draft["difficulty"] })
                }
              >
                <option value="easy">easy</option>
                <option value="moderate">moderate</option>
                <option value="hard">hard</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="module">Reference module</Label>
              <Input
                id="module"
                value={draft.referenceModule}
                onChange={(event) => setDraft({ ...draft, referenceModule: event.target.value })}
                placeholder="Study module this item maps to"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="stem">Question stem</Label>
            <Textarea
              id="stem"
              rows={3}
              value={draft.stem}
              onChange={(event) => setDraft({ ...draft, stem: event.target.value })}
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="citations">Legal citations (semicolon separated)</Label>
              <Input
                id="citations"
                value={draft.legalCitations}
                onChange={(event) => setDraft({ ...draft, legalCitations: event.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tags">Tags (semicolon separated)</Label>
              <Input
                id="tags"
                value={draft.tags}
                onChange={(event) => setDraft({ ...draft, tags: event.target.value })}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="correct-rationale">Overall explanation of the correct answer</Label>
            <Textarea
              id="correct-rationale"
              rows={3}
              value={draft.correctRationale}
              onChange={(event) => setDraft({ ...draft, correctRationale: event.target.value })}
            />
          </div>

          <div className="space-y-3">
            {draft.options.map((option, index) => (
              <div key={index} className="rounded-xl border border-line/60 bg-surface/40 p-4">
                <div className="flex flex-wrap items-center gap-3">
                  <Input
                    value={option.label}
                    onChange={(event) => updateOption(index, { label: event.target.value })}
                    className="h-9 w-16"
                    aria-label="Option label"
                  />
                  <label className="inline-flex items-center gap-2 text-xs text-subtle">
                    <input
                      type="radio"
                      name="correct-option"
                      checked={option.isCorrect}
                      onChange={() =>
                        setDraft({
                          ...draft,
                          options: draft.options.map((entry, entryIndex) => ({
                            ...entry,
                            isCorrect: entryIndex === index,
                          })),
                        })
                      }
                    />
                    correct
                  </label>
                  {draft.options.length > 2 ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          options: draft.options.filter((_, entryIndex) => entryIndex !== index),
                        })
                      }
                    >
                      <Trash2 className="h-4 w-4" />
                      Remove
                    </Button>
                  ) : null}
                </div>
                <div className="mt-3 space-y-2">
                  <Textarea
                    rows={2}
                    placeholder="Option text"
                    value={option.content}
                    onChange={(event) => updateOption(index, { content: event.target.value })}
                  />
                  <Textarea
                    rows={2}
                    placeholder={
                      option.isCorrect
                        ? "Why this option is correct"
                        : "Why this option is a distractor / legally invalid"
                    }
                    value={option.rationale}
                    onChange={(event) => updateOption(index, { rationale: event.target.value })}
                  />
                </div>
              </div>
            ))}
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                setDraft({
                  ...draft,
                  options: [
                    ...draft.options,
                    { label: nextLabel(draft.options), content: "", isCorrect: false, rationale: "" },
                  ],
                })
              }
            >
              <Plus className="h-4 w-4" />
              Add option
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={saveDraft} disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {draft.id ? "Save changes" : "Create question"}
            </Button>
            {draft.id ? (
              <Button variant="ghost" onClick={() => setDraft(emptyDraft(domains[0]?.id ?? ""))}>
                Cancel edit
              </Button>
            ) : null}
            {message ? <span className="text-sm text-subtle">{message}</span> : null}
            {error ? <span className="text-sm text-red-300">{error}</span> : null}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Bulk upload</CardTitle>
          <CardDescription>
            CSV columns: {CSV_COLUMNS.join(", ")}. Semicolons separate citations and tags. JSON files must
            contain an array of objects matching the same field names, with an <code>options</code> array.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-line/70 bg-elevated/40 px-4 py-2 text-sm text-ink hover:bg-elevated/70">
            <Upload className="h-4 w-4" />
            Choose CSV or JSON file
            <input
              type="file"
              accept=".csv,.json"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void upload(file);
                event.target.value = "";
              }}
            />
          </label>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Question bank ({questions.length})</CardTitle>
          <CardDescription>Select a question to edit it, or retire items no longer in use.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <Select
              value={filterDomain}
              onChange={(event) => setFilterDomain(event.target.value)}
              className="h-9 w-56"
            >
              <option value="all">All sub-domains</option>
              {domains.map((domain) => (
                <option key={domain.id} value={domain.id}>
                  {domain.name}
                </option>
              ))}
            </Select>
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search stems"
              className="h-9 w-64"
            />
          </div>

          {visible.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line/60 p-6 text-center text-sm text-subtle">
              No questions match the current filters.
            </p>
          ) : (
            <ul className="space-y-2">
              {visible.map((item) => (
                <li
                  key={item.question.id}
                  className={cn(
                    "flex flex-wrap items-start gap-3 rounded-xl border border-line/60 bg-surface/40 p-4",
                    !item.question.is_active && "opacity-60",
                  )}
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-ink">{item.question.stem}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <Badge>{domainName.get(item.question.domain_id) ?? "Unknown"}</Badge>
                      <Badge tone="accent">{item.question.difficulty}</Badge>
                      {!item.question.is_active ? <Badge tone="warning">retired</Badge> : null}
                      {item.question.legal_citations.map((citation) => (
                        <Badge key={citation}>{citation}</Badge>
                      ))}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => loadForEdit(item)}>
                      Edit
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => remove(item.question.id)} disabled={busy}>
                      Delete
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );

  function updateOption(index: number, patch: Partial<DraftOption>) {
    setDraft({
      ...draft,
      options: draft.options.map((option, entryIndex) =>
        entryIndex === index ? { ...option, ...patch } : option,
      ),
    });
  }
}

function nextLabel(options: DraftOption[]): string {
  const alphabet = "ABCDEFGH".split("");
  const used = new Set(options.map((option) => option.label.toUpperCase()));
  return alphabet.find((letter) => !used.has(letter)) ?? String(options.length + 1);
}

function splitList(value: string): string[] {
  return value
    .split(";")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

interface BulkRow {
  domainCode: string;
  stem: string;
  difficulty: string;
  legalCitations: string[];
  tags: string[];
  correctRationale: string;
  referenceModule: string | null;
  options: DraftOption[];
}

function parseJson(text: string): unknown[] {
  const parsed = JSON.parse(text);
  if (!Array.isArray(parsed)) throw new Error("JSON file must contain an array of question objects.");
  return parsed;
}

function parseCsv(text: string): BulkRow[] {
  const result = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (header) => header.trim(),
  });
  if (result.errors.length) {
    throw new Error(`CSV parse error on row ${result.errors[0].row}: ${result.errors[0].message}`);
  }

  return result.data.map((row) => {
    const correctLabel = (row.correctLabel ?? "").trim().toUpperCase();
    const options: DraftOption[] = ["A", "B", "C", "D", "E"]
      .filter((letter) => (row[`option${letter}`] ?? "").trim())
      .map((letter) => ({
        label: letter,
        content: (row[`option${letter}`] ?? "").trim(),
        isCorrect: letter === correctLabel,
        rationale: (row[`rationale${letter}`] ?? "").trim(),
      }));

    return {
      domainCode: (row.domainCode ?? "").trim(),
      stem: (row.stem ?? "").trim(),
      difficulty: (row.difficulty ?? "moderate").trim(),
      legalCitations: splitList(row.legalCitations ?? ""),
      tags: splitList(row.tags ?? ""),
      correctRationale: (row.correctRationale ?? "").trim(),
      referenceModule: (row.referenceModule ?? "").trim() || null,
      options,
    };
  });
}
