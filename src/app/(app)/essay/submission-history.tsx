"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { EssayPromptRow, EssaySubmissionRow } from "@/lib/database.types";
import type { EssayEvaluation } from "@/lib/rubric";
import { cn, formatDateTime } from "@/lib/utils";

export function SubmissionHistory({
  submissions,
  prompts,
}: {
  submissions: EssaySubmissionRow[];
  prompts: EssayPromptRow[];
}) {
  if (submissions.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-line/60 p-6 text-center text-sm text-subtle">
        You have not submitted an essay yet.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {submissions.map((submission) => (
        <SubmissionRow
          key={submission.id}
          submission={submission}
          promptTitle={prompts.find((prompt) => prompt.id === submission.prompt_id)?.title ?? "Prompt"}
        />
      ))}
    </div>
  );
}

function SubmissionRow({
  submission,
  promptTitle,
}: {
  submission: EssaySubmissionRow;
  promptTitle: string;
}) {
  const [open, setOpen] = useState(false);
  const evaluation = submission.scores as unknown as EssayEvaluation | null;

  return (
    <div className="rounded-xl border border-line/60 bg-surface/40">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center gap-3 p-4 text-left"
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm text-ink">{promptTitle}</span>
          <span className="block text-xs text-subtle">
            {formatDateTime(submission.submitted_at)} · {submission.word_count} words
            {submission.model ? ` · ${submission.model}` : ""}
          </span>
        </span>
        <Badge
          tone={
            submission.status === "graded" ? "accent" : submission.status === "failed" ? "danger" : "neutral"
          }
        >
          {submission.status === "graded" && submission.overall_score !== null
            ? `${Number(submission.overall_score)}%`
            : submission.status}
        </Badge>
        <ChevronDown className={cn("h-4 w-4 text-subtle transition", open && "rotate-180")} />
      </button>

      {open ? (
        <div className="space-y-3 border-t border-line/50 p-4 text-sm">
          {submission.status === "failed" ? (
            <p className="text-red-300">{submission.error}</p>
          ) : evaluation ? (
            <>
              <p className="text-subtle">{evaluation.overallFeedback}</p>
              {evaluation.criteria.map((entry) => (
                <div key={entry.key} className="rounded-lg border border-line/50 bg-elevated/40 p-3">
                  <p className="font-medium text-ink">
                    {entry.key} — {entry.score}/100
                  </p>
                  <p className="mt-1 text-subtle">{entry.justification}</p>
                </div>
              ))}
            </>
          ) : (
            <p className="text-subtle">Evaluation pending.</p>
          )}
        </div>
      ) : null}
    </div>
  );
}
