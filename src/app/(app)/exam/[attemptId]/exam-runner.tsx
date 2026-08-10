"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, ChevronLeft, ChevronRight, Loader2, TimerIcon, XCircle } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useExamTimer } from "@/lib/hooks/use-exam-timer";
import { cn, formatSeconds } from "@/lib/utils";
import type { Difficulty } from "@/lib/database.types";

export interface ExamQuestion {
  id: string;
  position: number;
  stem: string;
  difficulty: Difficulty;
  domainName: string;
  selectedOptionId: string | null;
  timeSpentMs: number;
  options: { id: string; label: string; content: string }[];
}

interface RevealedOption {
  id: string;
  label: string;
  content: string;
  is_correct: boolean;
  rationale: string;
}

interface Revealed {
  isCorrect: boolean;
  options: RevealedOption[];
  question: { correct_rationale: string; legal_citations: string[]; reference_module: string | null } | null;
}

export function ExamRunner({
  attemptId,
  mode,
  endsAtMs,
  passingThreshold,
  questions,
}: {
  attemptId: string;
  mode: "practice" | "mock";
  endsAtMs: number;
  passingThreshold: number;
  questions: ExamQuestion[];
}) {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string | null>>(() =>
    Object.fromEntries(questions.map((question) => [question.id, question.selectedOptionId])),
  );
  const [revealed, setRevealed] = useState<Record<string, Revealed>>({});
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const accumulatedRef = useRef<Record<string, number>>(
    Object.fromEntries(questions.map((question) => [question.id, question.timeSpentMs])),
  );
  const enteredAtRef = useRef<number>(Date.now());
  const submittedRef = useRef(false);

  const current = questions[index];

  const submit = useCallback(async () => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);
    try {
      const response = await fetch(`/api/attempts/${attemptId}/submit`, { method: "POST" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Submission failed.");
      router.replace(`/report/${attemptId}`);
    } catch (err) {
      submittedRef.current = false;
      setError(err instanceof Error ? err.message : "Submission failed.");
      setSubmitting(false);
    }
  }, [attemptId, router]);

  const remainingSeconds = useExamTimer(endsAtMs, submit);

  useEffect(() => {
    enteredAtRef.current = Date.now();
  }, [index]);

  function timeForCurrent(): number {
    const elapsed = Date.now() - enteredAtRef.current;
    return (accumulatedRef.current[current.id] ?? 0) + elapsed;
  }

  async function selectOption(optionId: string) {
    if (!current || submitting) return;
    if (mode === "practice" && revealed[current.id]) return;

    const totalMs = timeForCurrent();
    accumulatedRef.current[current.id] = totalMs;
    enteredAtRef.current = Date.now();
    setAnswers((prev) => ({ ...prev, [current.id]: optionId }));
    setSaving(true);
    setError(null);

    try {
      const response = await fetch(`/api/attempts/${attemptId}/answer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId: current.id, optionId, timeSpentMs: Math.round(totalMs) }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Could not record the answer.");
      if (mode === "practice" && payload.options) {
        setRevealed((prev) => ({ ...prev, [current.id]: payload as Revealed }));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not record the answer.");
    } finally {
      setSaving(false);
    }
  }

  function move(delta: number) {
    accumulatedRef.current[current.id] = timeForCurrent();
    setIndex((value) => Math.min(questions.length - 1, Math.max(0, value + delta)));
  }

  if (!current) {
    return (
      <Card>
        <CardContent className="p-8 text-center text-sm text-subtle">
          This attempt contains no questions. Ask an administrator to populate the question bank.
        </CardContent>
      </Card>
    );
  }

  const answeredCount = Object.values(answers).filter(Boolean).length;
  const reveal = revealed[current.id];
  const lowTime = remainingSeconds !== null && remainingSeconds <= 60;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            {mode === "mock" ? "Mock examination" : "Practice set"}
          </h1>
          <p className="text-sm text-subtle">
            {answeredCount} of {questions.length} answered · benchmark {passingThreshold}%
          </p>
        </div>
        <div
          className={cn(
            "inline-flex items-center gap-2 rounded-xl border px-4 py-2 font-mono text-lg",
            lowTime ? "border-red-400/60 bg-red-500/10 text-red-300" : "border-line/70 bg-elevated/60 text-ink",
          )}
          aria-live="polite"
        >
          <TimerIcon className="h-5 w-5" />
          {remainingSeconds === null ? "--:--" : formatSeconds(remainingSeconds)}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {questions.map((question, position) => (
          <button
            key={question.id}
            type="button"
            onClick={() => {
              accumulatedRef.current[current.id] = timeForCurrent();
              setIndex(position);
            }}
            className={cn(
              "h-8 w-8 rounded-lg border text-xs transition",
              position === index
                ? "border-accent bg-accent/20 text-ink"
                : answers[question.id]
                  ? "border-line/70 bg-elevated/80 text-ink"
                  : "border-line/50 bg-surface/40 text-subtle hover:bg-elevated/60",
            )}
          >
            {question.position}
          </button>
        ))}
      </div>

      <Card>
        <CardHeader className="gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="accent">{current.domainName}</Badge>
            <Badge className="capitalize">{current.difficulty}</Badge>
            <span className="text-xs text-subtle">
              Item {current.position} of {questions.length}
            </span>
          </div>
          <CardTitle className="text-lg font-medium leading-relaxed">{current.stem}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {current.options.map((option) => {
            const selected = answers[current.id] === option.id;
            const revealedOption = reveal?.options.find((item) => item.id === option.id);
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => selectOption(option.id)}
                disabled={Boolean(reveal) || submitting}
                className={cn(
                  "flex w-full items-start gap-3 rounded-xl border p-4 text-left transition",
                  selected ? "border-accent/70 bg-accent/10" : "border-line/60 bg-surface/40",
                  !reveal && "hover:bg-elevated/60",
                  revealedOption?.is_correct && "border-emerald-400/70 bg-emerald-500/10",
                  revealedOption && !revealedOption.is_correct && selected && "border-red-400/70 bg-red-500/10",
                )}
              >
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-line/70 text-xs font-semibold text-ink">
                  {option.label}
                </span>
                <span className="flex-1 text-sm text-ink">{option.content}</span>
                {revealedOption ? (
                  revealedOption.is_correct ? (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                  ) : (
                    <XCircle className="h-5 w-5 shrink-0 text-red-400" />
                  )
                ) : null}
              </button>
            );
          })}

          {saving ? (
            <p className="flex items-center gap-2 text-xs text-subtle">
              <Loader2 className="h-3 w-3 animate-spin" /> Saving response…
            </p>
          ) : null}
          {error ? (
            <p className="flex items-center gap-2 text-sm text-red-300">
              <AlertCircle className="h-4 w-4" /> {error}
            </p>
          ) : null}
        </CardContent>
      </Card>

      {reveal ? <RationalePanel reveal={reveal} /> : null}

      <div className="flex items-center justify-between gap-3">
        <Button variant="outline" onClick={() => move(-1)} disabled={index === 0}>
          <ChevronLeft className="h-4 w-4" /> Previous
        </Button>
        <div className="flex gap-2">
          {index === questions.length - 1 ? (
            <Button onClick={submit} disabled={submitting}>
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Submit and score
            </Button>
          ) : (
            <Button onClick={() => move(1)}>
              Next <ChevronRight className="h-4 w-4" />
            </Button>
          )}
          {index !== questions.length - 1 ? (
            <Button variant="outline" onClick={submit} disabled={submitting}>
              Submit early
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function RationalePanel({ reveal }: { reveal: Revealed }) {
  const correct = reveal.options.find((option) => option.is_correct);
  const incorrect = reveal.options.filter((option) => !option.is_correct);

  return (
    <Card className="animate-fade-in">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {reveal.isCorrect ? (
            <>
              <CheckCircle2 className="h-5 w-5 text-emerald-400" /> Correct
            </>
          ) : (
            <>
              <XCircle className="h-5 w-5 text-red-400" /> Incorrect
            </>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        {correct ? (
          <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/10 p-4">
            <p className="mb-1 font-semibold text-emerald-300">
              Why option {correct.label} is correct
            </p>
            <p className="text-ink">{correct.rationale}</p>
            {reveal.question?.correct_rationale ? (
              <p className="mt-2 text-subtle">{reveal.question.correct_rationale}</p>
            ) : null}
          </div>
        ) : null}

        {incorrect.map((option) => (
          <div key={option.id} className="rounded-xl border border-line/60 bg-surface/40 p-4">
            <p className="mb-1 font-semibold text-red-300">Why option {option.label} is wrong</p>
            <p className="text-ink">{option.rationale}</p>
          </div>
        ))}

        {reveal.question?.legal_citations?.length ? (
          <p className="text-xs text-subtle">
            Authorities: {reveal.question.legal_citations.join(" · ")}
          </p>
        ) : null}
        {reveal.question?.reference_module ? (
          <p className="text-xs text-subtle">Reference module: {reveal.question.reference_module}</p>
        ) : null}
      </CardContent>
    </Card>
  );
}
