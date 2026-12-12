/** Weak detection, re-teaching focus and prerequisite back-propagation (SPEC §6.7). Pure. */
import type { WeakRule } from "@/lib/settings";
import type { AttemptFact } from "./types";

export type OpenDoubtLite = { nodeId: string; misconceptionTag: string | null; createdAt: Date; status: "open" | "resolved" };

export type WeakCheck = { weak: boolean; reasons: string[]; rollingAccuracy: number | null };

/**
 * Evaluates the weak triggers for one node. Only meaningful for COMPLETE topics
 * (the state machine ignores weak triggers in other states).
 */
export function checkWeak(params: {
  nodeId: string;
  attempts: AttemptFact[]; // all attempts on the node, any mode
  doubts: OpenDoubtLite[];
  rule: WeakRule;
  strict: boolean;
  now: Date;
  /** The attempt that was just recorded, for strict mode. */
  latest?: AttemptFact;
  /** Score of a just-finished spaced review quiz, if any. */
  reviewScore?: number;
}): WeakCheck {
  const { nodeId, attempts, doubts, rule, strict, now, latest, reviewScore } = params;
  const reasons: string[] = [];
  const mine = attempts
    .filter((a) => a.nodeIds.includes(nodeId) && !a.skipped)
    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  const win = mine.slice(-rule.rollingWindow);
  const rollingAccuracy = win.length ? win.filter((a) => a.isCorrect).length / win.length : null;

  if (win.length >= rule.rollingWindow && rollingAccuracy !== null && rollingAccuracy < rule.rollingThreshold)
    reasons.push(`Accuracy over the last ${rule.rollingWindow} attempts is ${Math.round(rollingAccuracy * 100)}% (below ${Math.round(rule.rollingThreshold * 100)}%)`);

  const since = now.getTime() - rule.misconceptionDays * 86_400_000;
  const counts = new Map<string, number>();
  for (const d of doubts) {
    if (d.status !== "open" || d.nodeId !== nodeId || !d.misconceptionTag || d.createdAt.getTime() < since) continue;
    counts.set(d.misconceptionTag, (counts.get(d.misconceptionTag) ?? 0) + 1);
  }
  for (const [tag, n] of counts)
    if (n >= rule.misconceptionCount) reasons.push(`${n} open doubts with misconception "${tag}" in ${rule.misconceptionDays} days`);

  if (reviewScore !== undefined && reviewScore < rule.reviewPassThreshold)
    reasons.push(`Spaced review score ${Math.round(reviewScore * 100)}% (below ${Math.round(rule.reviewPassThreshold * 100)}%)`);

  if (strict && latest && latest.nodeIds.includes(nodeId) && !latest.isCorrect)
    reasons.push("Strict weak mode: a wrong answer");

  return { weak: reasons.length > 0, reasons, rollingAccuracy };
}

export type WeakFocus = { subconcepts: string[]; misconceptions: string[]; types: string[] };

/** What exactly is failing: the subconcepts, misconceptions and question types of recent misses. */
export function weakFocus(nodeId: string, attempts: AttemptFact[], lookback = 30): WeakFocus {
  const recent = attempts
    .filter((a) => a.nodeIds.includes(nodeId))
    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
    .slice(-lookback)
    .filter((a) => !a.isCorrect || a.skipped || a.notSure);
  const rank = (xs: string[]) => {
    const m = new Map<string, number>();
    for (const x of xs) m.set(x, (m.get(x) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k);
  };
  return {
    subconcepts: rank(recent.flatMap((a) => a.subconceptTags)),
    misconceptions: rank(recent.map((a) => a.misconceptionTag).filter((x): x is string => !!x)),
    types: rank(recent.map((a) => a.type)),
  };
}

/** Mini-gauntlet result: pass at ≥ rule.miniGauntletPass over at least rule.miniGauntletSize answers. */
export function miniGauntletResult(answers: { isCorrect: boolean }[], rule: WeakRule): { done: boolean; passed: boolean; score: number } {
  const n = answers.length;
  const score = n ? answers.filter((a) => a.isCorrect).length / n : 0;
  const done = n >= rule.miniGauntletSize;
  return { done, passed: done && score >= rule.miniGauntletPass, score };
}

/**
 * Prerequisite back-propagation: misconceptions behind a weak topic that are OWNED by one of its
 * prerequisites (direct or transitive) mark that prerequisite "suspect".
 */
export function suspectPrerequisites(params: {
  nodeId: string;
  misconceptions: string[];
  ownerOf: (tag: string) => string | null;
  prerequisitesOf: (nodeId: string) => string[];
}): string[] {
  const { nodeId, misconceptions, ownerOf, prerequisitesOf } = params;
  const ancestors = new Set<string>();
  const stack = [...prerequisitesOf(nodeId)];
  while (stack.length) {
    const p = stack.pop()!;
    if (ancestors.has(p)) continue;
    ancestors.add(p);
    stack.push(...prerequisitesOf(p));
  }
  const out = new Set<string>();
  for (const m of misconceptions) {
    const owner = ownerOf(m);
    if (owner && owner !== nodeId && ancestors.has(owner)) out.add(owner);
  }
  return [...out];
}
