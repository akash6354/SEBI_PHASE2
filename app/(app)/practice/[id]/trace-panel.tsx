"use client";
import type { ServedQuestion } from "@/lib/learner/session";

/** Trace mode (SPEC §6.9). The table-filling and first-divergence diagnosis are built in Milestone 2. */
export function TracePanel({ question }: { question: ServedQuestion }) {
  const tags = Object.entries(question.lineTags).map(([l, t]) => `line ${l}: ${t}`).join(" · ");
  if (!question.hasTrace)
    return (
      <div className="rounded-xl border p-3 text-sm text-muted-foreground">
        No recorded execution trace for this question yet. Line concept tags: {tags || "none"}.
      </div>
    );
  return <div className="rounded-xl border p-3 text-sm">Trace available.</div>;
}
