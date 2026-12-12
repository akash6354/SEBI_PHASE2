/** Doubts (SPEC §6.6): when they are created and when they are resolved. Pure. */
import type { AttemptFact } from "./types";

export type DoubtKind = "wrong" | "skipped" | "not_sure";

export const DOUBT_REASONS = ["concept gap", "trace slip", "language trap", "misread", "careless", "time pressure"] as const;

/** A question goes to Doubts when answered wrong, skipped ("I don't know") or marked "not sure". */
export function doubtKindFor(a: Pick<AttemptFact, "isCorrect" | "skipped" | "notSure">): DoubtKind | null {
  if (a.skipped) return "skipped";
  if (!a.isCorrect) return "wrong";
  if (a.notSure) return "not_sure";
  return null;
}

export type DoubtRef = {
  questionId: string;
  groupId: string;
  nodeId: string;
  type: string;
  misconceptionTag: string | null;
  createdAt: Date;
};

export type ResolveStep = { questionId: string; day: string };

/** Calendar day in the learner's timezone (two answers on the same day count once). */
export function dayKey(d: Date, timeZone = "Asia/Kolkata"): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

/**
 * Does this attempt count toward resolving the doubt? It must be a correct answer to a FRESH variant
 * (a different question group — re-answering the identical question never counts) that targets the
 * same concept (node), type and misconception, answered after the doubt was raised.
 */
export function countsTowardResolution(d: DoubtRef, a: AttemptFact): boolean {
  if (!a.isCorrect || a.skipped || a.notSure) return false;
  if (a.createdAt.getTime() <= d.createdAt.getTime()) return false;
  if (a.groupId === d.groupId) return false;
  if (!a.nodeIds.includes(d.nodeId)) return false;
  if (a.type !== d.type) return false;
  if (d.misconceptionTag && !a.misconceptionTargets.includes(d.misconceptionTag)) return false;
  return true;
}

/**
 * Resolution rule: 2 fresh variants correct on 2 different days.
 * Returns the progress (one entry per distinct day, earliest first) and whether it is resolved.
 */
export function resolveProgress(
  d: DoubtRef,
  attempts: AttemptFact[],
  opts: { required?: number; timeZone?: string } = {},
): { steps: ResolveStep[]; resolved: boolean } {
  const required = opts.required ?? 2;
  const steps: ResolveStep[] = [];
  const days = new Set<string>();
  const groups = new Set<string>();
  const sorted = [...attempts].sort((x, y) => x.createdAt.getTime() - y.createdAt.getTime());
  for (const a of sorted) {
    if (!countsTowardResolution(d, a)) continue;
    const day = dayKey(a.createdAt, opts.timeZone);
    // Two different days AND two different fresh variants.
    if (days.has(day) || groups.has(a.groupId)) continue;
    days.add(day);
    groups.add(a.groupId);
    steps.push({ questionId: a.questionId, day });
  }
  return { steps, resolved: steps.length >= required };
}
