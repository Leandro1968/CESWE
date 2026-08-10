import * as React from "react";

import { cn } from "@/lib/utils";

type Tone = "neutral" | "accent" | "success" | "danger" | "warning";

const tones: Record<Tone, string> = {
  neutral: "border-line/70 bg-elevated/70 text-subtle",
  accent: "border-accent/50 bg-accent/15 text-accent",
  success: "border-emerald-400/40 bg-emerald-500/15 text-emerald-300",
  danger: "border-red-400/40 bg-red-500/15 text-red-300",
  warning: "border-amber-400/40 bg-amber-500/15 text-amber-300",
};

export function Badge({
  tone = "neutral",
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
