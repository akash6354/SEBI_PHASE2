/** Analytics computations (SPEC §6.10, §11). Pure functions over attempt facts. */
import type { AttemptFact } from "@/lib/engine/types";

export type Acc = { key: string; n: number; correct: number; accuracy: number };

export function accuracyBy(facts: AttemptFact[], keyOf: (a: AttemptFact) => string | string[] | null): Acc[] {
  const m = new Map<string, { n: number; correct: number }>();
  for (const a of facts) {
    if (a.skipped) continue;
    const ks = keyOf(a);
    for (const k of Array.isArray(ks) ? ks : ks ? [ks] : []) {
      const v = m.get(k) ?? { n: 0, correct: 0 };
      v.n++; if (a.isCorrect) v.correct++;
      m.set(k, v);
    }
  }
  return [...m.entries()].map(([key, v]) => ({ key, ...v, accuracy: v.correct / v.n })).sort((a, b) => b.n - a.n);
}

export type ConfidenceRow = {
  tag: "sure" | "fifty" | "guess" | "untagged";
  n: number;
  accuracy: number;
  /** Expected marks per attempt under the configured marking. */
  expectedPerAttempt: number;
  /** Total marks these answers would have earned (correct × marks − wrong × negative). */
  netMarks: number;
  recommendation: "attempt" | "skip" | "too few answers";
};

/**
 * Real accuracy per confidence tag and the net effect of negative marking. Attempting pays off when
 * p·marks − (1 − p)·negative > 0, i.e. p > negative / (marks + negative) — 20% for +1/−0.25.
 */
export function confidenceCalibration(facts: AttemptFact[] & { confidence?: string | null }[], marks: number, negative: number, minN = 10): { rows: ConfidenceRow[]; breakEven: number } {
  const breakEven = negative / (marks + negative);
  const tags = ["sure", "fifty", "guess", "untagged"] as const;
  const rows = tags.map((tag) => {
    const xs = facts.filter((a) => !a.skipped && ((a as { confidence?: string | null }).confidence ?? "untagged") === tag);
    const n = xs.length;
    const correct = xs.filter((a) => a.isCorrect).length;
    const p = n ? correct / n : 0;
    return {
      tag, n, accuracy: p,
      expectedPerAttempt: p * marks - (1 - p) * negative,
      netMarks: correct * marks - (n - correct) * negative,
      recommendation: n < minN ? "too few answers" : p > breakEven ? "attempt" : "skip",
    } as ConfidenceRow;
  });
  return { rows, breakEven };
}

export type TimeRow = { key: string; n: number; avgSec: number; overPace: number };
export function timeVsPace(facts: (AttemptFact & { timeMs?: number })[], targetSec: number, keyOf: (a: AttemptFact) => string): TimeRow[] {
  const m = new Map<string, number[]>();
  for (const a of facts) {
    const t = (a as { timeMs?: number }).timeMs;
    if (!t) continue;
    m.set(keyOf(a), [...(m.get(keyOf(a)) ?? []), t / 1000]);
  }
  return [...m.entries()].map(([key, ts]) => ({ key, n: ts.length, avgSec: ts.reduce((s, x) => s + x, 0) / ts.length, overPace: ts.filter((x) => x > targetSec).length / ts.length })).sort((a, b) => b.avgSec - a.avgSec);
}

export type Readiness = { score: number; parts: { mastery: number; mocks: number | null; retention: number; backlog: number } };

/**
 * Readiness (0–100): syllabus mastery weighted by weightage, recent mock scores vs cutoffs, review retention
 * and doubt backlog (SPEC §11). Weights: 50 / 25 / 15 / 10 (mocks' share goes to mastery until a mock exists).
 */
export function readiness(params: {
  leaves: { weight: number; state: string; accuracy: number | null }[];
  mockRatio: number | null; // projected / aggregate cutoff, capped at 1.25
  completeTopics: number;
  overdueReviews: number;
  openDoubts: number;
}): Readiness {
  const totalW = params.leaves.reduce((s, l) => s + l.weight, 0) || 1;
  const mastery = params.leaves.reduce((s, l) => s + l.weight * (l.state === "complete" ? 1 : l.state === "weak" ? 0.4 : l.state === "learning" ? 0.6 * (l.accuracy ?? 0) : 0), 0) / totalW;
  const retention = params.completeTopics ? 1 - params.overdueReviews / params.completeTopics : 0;
  const backlog = Math.max(0, 1 - params.openDoubts / 100);
  const mocks = params.mockRatio === null ? null : Math.min(1, params.mockRatio / 1.25);
  const score = mocks === null
    ? 75 * mastery + 15 * retention + 10 * backlog
    : 50 * mastery + 25 * mocks + 15 * retention + 10 * backlog;
  return { score: Math.round(score), parts: { mastery, mocks, retention, backlog } };
}
