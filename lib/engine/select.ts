/** Picking the next question (SPEC §6.5 gauntlet walk, §9.5 no-repeat guarantee). Pure. */
import { DIFFICULTIES, type QuestionType } from "@/lib/content/schemas";
import { cellKey, type Coverage, type CellKey } from "./coverage";
import type { QuestionMeta } from "./types";

export type Requeue = { misconception: string; type: string; nodeId: string; afterCount: number; fromGroup: string };

export type Freshness = {
  seen: Set<string>; // question ids the learner has seen
  seenGroups: Set<string>; // groups with any seen language variant
  recentGroups: string[]; // groups served in the last few questions (avoid immediate repeats)
};

/** How many of the most recent groups count as "recent". */
export const RECENT_WINDOW = 4;

/** Deterministic PRNG so selection is reproducible in tests. */
export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 0x100000000; };
}

/**
 * Freshness tiers: 0 = unseen question in an unseen group, 1 = unseen language variant of a seen group,
 * 2 = seen before (pool for that cell exhausted). Lower is better. Groups served in this session are last.
 */
export function freshnessTier(q: QuestionMeta, f: Freshness): number {
  if (f.recentGroups.includes(q.groupId)) return 3;
  if (f.seen.has(q.id)) return 2;
  if (f.seenGroups.has(q.groupId)) return 1;
  return 0;
}

/** Picks the freshest candidate; ties broken randomly but preferring the learner's languages in rotation. */
export function pickFreshest(cands: QuestionMeta[], f: Freshness, preferred: readonly string[], rand: () => number, allowSeen = true): QuestionMeta | null {
  const usable = cands.filter((q) => q.language === null || preferred.includes(q.language));
  if (!usable.length) return null;
  let best = Infinity;
  for (const q of usable) best = Math.min(best, freshnessTier(q, f));
  if (!allowSeen && best >= 2) return null;
  const pool = usable.filter((q) => freshnessTier(q, f) === best);
  return pool[Math.floor(rand() * pool.length)] ?? null;
}

/** Order in which the gauntlet walks the coverage matrix: by difficulty, then by type. */
export function gauntletCellOrder(cov: Coverage): CellKey[] {
  const out: CellKey[] = [];
  for (const d of DIFFICULTIES) for (const t of cov.applicableTypes) out.push(cellKey(t, d));
  return out;
}

export type GauntletPick = { question: QuestionMeta; reason: "requeue" | "cell" | "mixed"; requeueUsed?: Requeue };

/** Prefer candidates in groups the learner has not yet answered correctly (they are what can still move a cell). */
function preferUncredited(cands: QuestionMeta[], credited: Set<string>): QuestionMeta[] {
  const open = cands.filter((q) => !credited.has(q.groupId));
  return open.length ? open : cands;
}

/**
 * Gauntlet: (1) a due re-queue — a fresh variant targeting a misconception missed earlier in this gauntlet;
 * (2) the first unsatisfied cell (easy → exam_plus) that still has fresh content;
 * (3) otherwise mixed practice (hard first) until the accuracy criteria are met.
 */
export function pickGauntlet(params: {
  questions: QuestionMeta[];
  coverage: Coverage;
  fresh: Freshness;
  preferred: readonly string[];
  requeue: Requeue[];
  answeredCount: number;
  seed: number;
  /** Groups already answered correctly in this node (they no longer move coverage). */
  creditedGroups?: Set<string>;
}): GauntletPick | null {
  const { questions, coverage, fresh, preferred, requeue, answeredCount, seed } = params;
  const credited = params.creditedGroups ?? new Set<string>();
  const rand = rng(seed);

  for (const r of requeue) {
    if (r.afterCount > answeredCount) continue;
    const cands = questions.filter((q) => q.groupId !== r.fromGroup && q.misconceptionTargets.includes(r.misconception));
    const sameType = cands.filter((q) => q.type === r.type);
    // Fresh first; if the pool for this misconception is exhausted, a seen variant from another group still re-checks it.
    const q = pickFreshest(sameType, fresh, preferred, rand, false) ?? pickFreshest(cands, fresh, preferred, rand, false) ?? pickFreshest(cands, fresh, preferred, rand, true);
    if (q) return { question: q, reason: "requeue", requeueUsed: r };
  }

  // Walk unsatisfied cells easy → exam_plus. First pass: fresh content only; second pass: the pool for the
  // cell is exhausted, so repeats are allowed (SPEC §9.5) — but only of groups not yet answered correctly.
  const order = gauntletCellOrder(coverage);
  for (const allowSeen of [false, true]) {
    for (const key of order) {
      const cell = coverage.byKey.get(key)!;
      if (cell.satisfied || cell.availableGroups === 0) continue;
      const inCell = preferUncredited(questions.filter((x) => cellKey(x.type, x.difficulty) === key), credited);
      const q = pickFreshest(inCell.filter((x) => !credited.has(x.groupId)), fresh, preferred, rand, allowSeen);
      if (q) return { question: q, reason: "cell" };
    }
  }

  const hardFirst = [...questions].sort((a, b) => DIFFICULTIES.indexOf(b.difficulty) - DIFFICULTIES.indexOf(a.difficulty));
  const tierOf = (q: QuestionMeta) => freshnessTier(q, fresh);
  const minTier = Math.min(...hardFirst.map(tierOf));
  if (!Number.isFinite(minTier)) return null;
  const band = hardFirst.filter((q) => tierOf(q) === minTier);
  const q = pickFreshest(band.slice(0, Math.max(6, Math.ceil(band.length / 2))), fresh, preferred, rand) ?? pickFreshest(questions, fresh, preferred, rand);
  return q ? { question: q, reason: "mixed" } : null;
}

/** Mixed pick across types/difficulties for reviews, sprints, diagnostics and custom sets. */
export function pickMixed(params: {
  questions: QuestionMeta[];
  fresh: Freshness;
  preferred: readonly string[];
  seed: number;
  avoidTypes?: QuestionType[];
}): QuestionMeta | null {
  const rand = rng(params.seed);
  const varied = params.avoidTypes?.length ? params.questions.filter((q) => !params.avoidTypes!.includes(q.type)) : params.questions;
  return pickFreshest(varied.length ? varied : params.questions, params.fresh, params.preferred, rand);
}

/** "Fresh questions remaining" estimate per topic (SPEC §9.5). */
export function freshRemaining(questions: QuestionMeta[], fresh: Freshness, preferred: readonly string[]): number {
  return questions.filter((q) => (q.language === null || preferred.includes(q.language)) && !fresh.seen.has(q.id) && !fresh.seenGroups.has(q.groupId)).length;
}
