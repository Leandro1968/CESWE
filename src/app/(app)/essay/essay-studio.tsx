"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import CharacterCount from "@tiptap/extension-character-count";
import { Bold, Italic, List, ListOrdered, Loader2, Send, Undo2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label, Select } from "@/components/ui/input";
import type { EssayPromptRow } from "@/lib/database.types";
import type { EssayEvaluation, RubricCriterion } from "@/lib/rubric";
import { cn } from "@/lib/utils";

export function EssayStudio({
  prompts,
  criteria,
}: {
  prompts: EssayPromptRow[];
  criteria: RubricCriterion[];
}) {
  const router = useRouter();
  const [promptId, setPromptId] = useState(prompts[0]?.id ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ overall: number; evaluation: EssayEvaluation } | null>(null);

  const prompt = prompts.find((item) => item.id === promptId) ?? prompts[0];

  const editor = useEditor({
    extensions: [StarterKit, CharacterCount],
    immediatelyRender: false,
    editorProps: {
      attributes: { class: "prose-editor" },
    },
  });

  const words = editor?.storage.characterCount.words() ?? 0;

  async function submit() {
    if (!editor || !prompt) return;
    const text = editor.getText().trim();
    if (!text) {
      setError("Write your response before submitting.");
      return;
    }
    if (words < prompt.min_words) {
      setError(`This prompt requires at least ${prompt.min_words} words. You have ${words}.`);
      return;
    }
    setError(null);
    setBusy(true);
    setResult(null);
    try {
      const response = await fetch("/api/essays", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          promptId: prompt.id,
          contentHtml: editor.getHTML(),
          contentText: text,
          wordCount: words,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Evaluation failed.");
      setResult({ overall: payload.overall, evaluation: payload.evaluation });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Evaluation failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{prompt ? prompt.title : "Select a prompt"}</CardTitle>
          <CardDescription>{prompt?.prompt}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="max-w-md space-y-1.5">
            <Label htmlFor="prompt">Prompt</Label>
            <Select id="prompt" value={promptId} onChange={(event) => setPromptId(event.target.value)}>
              {prompts.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.kind === "case" ? "Case analysis" : "Essay"} — {item.title}
                </option>
              ))}
            </Select>
          </div>

          <div className="rounded-2xl border border-line/60 bg-surface/40">
            <div className="flex flex-wrap items-center gap-1 border-b border-line/50 p-2">
              <ToolbarButton
                active={editor?.isActive("bold")}
                onClick={() => editor?.chain().focus().toggleBold().run()}
                label="Bold"
              >
                <Bold className="h-4 w-4" />
              </ToolbarButton>
              <ToolbarButton
                active={editor?.isActive("italic")}
                onClick={() => editor?.chain().focus().toggleItalic().run()}
                label="Italic"
              >
                <Italic className="h-4 w-4" />
              </ToolbarButton>
              <ToolbarButton
                active={editor?.isActive("bulletList")}
                onClick={() => editor?.chain().focus().toggleBulletList().run()}
                label="Bullet list"
              >
                <List className="h-4 w-4" />
              </ToolbarButton>
              <ToolbarButton
                active={editor?.isActive("orderedList")}
                onClick={() => editor?.chain().focus().toggleOrderedList().run()}
                label="Numbered list"
              >
                <ListOrdered className="h-4 w-4" />
              </ToolbarButton>
              <ToolbarButton onClick={() => editor?.chain().focus().undo().run()} label="Undo">
                <Undo2 className="h-4 w-4" />
              </ToolbarButton>
              <span className="ml-auto pr-2 text-xs text-subtle">
                {words} words
                {prompt ? ` · target ${prompt.min_words}–${prompt.max_words}` : ""}
              </span>
            </div>
            <div className="p-4">
              <EditorContent editor={editor} />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={submit} disabled={busy || !prompt}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Submit for AI evaluation
            </Button>
            {error ? <span className="text-sm text-red-300">{error}</span> : null}
          </div>
        </CardContent>
      </Card>

      {result ? (
        <Card className="animate-fade-in">
          <CardHeader>
            <CardTitle>Rubric evaluation — weighted score {result.overall}%</CardTitle>
            <CardDescription>{result.evaluation.overallFeedback}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {criteria.map((criterion) => {
              const scored = result.evaluation.criteria.find((entry) => entry.key === criterion.key);
              return (
                <div key={criterion.key} className="rounded-xl border border-line/60 bg-surface/40 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-medium text-ink">{criterion.label}</p>
                    <p className="text-ink">{scored ? `${scored.score}/100` : "Not scored"}</p>
                  </div>
                  {scored ? (
                    <>
                      <p className="mt-1 text-sm text-subtle">{scored.justification}</p>
                      {scored.improvements.length ? (
                        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-subtle">
                          {scored.improvements.map((item, index) => (
                            <li key={index}>{item}</li>
                          ))}
                        </ul>
                      ) : null}
                    </>
                  ) : null}
                </div>
              );
            })}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

function ToolbarButton({
  children,
  onClick,
  active,
  label,
}: {
  children: React.ReactNode;
  onClick: () => void;
  active?: boolean;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={cn(
        "rounded-lg p-2 text-subtle transition hover:bg-elevated/70 hover:text-ink",
        active && "bg-elevated text-ink",
      )}
    >
      {children}
    </button>
  );
}
