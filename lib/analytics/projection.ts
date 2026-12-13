/** Projected Phase 2 score from recent mocks (SPEC §11): weight1 × Paper 1 % + weight2 × Paper 2 %. */
import "server-only";
import { and, desc, eq, isNotNull, inArray } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { readExamConfig, paper } from "@/lib/exam-config";
import type { User } from "@/lib/identity";

export async function projectedScore(user: User, recent = 3) {
  const cfg = await readExamConfig();
  const p1 = paper(cfg, "paper1")!, p2 = paper(cfg, "paper2")!;
  const mocks = await db.select().from(schema.mocks)
    .where(and(eq(schema.mocks.userId, user.id), isNotNull(schema.mocks.submittedAt), inArray(schema.mocks.kind, ["paper1", "paper2"])))
    .orderBy(desc(schema.mocks.submittedAt)).limit(30);
  const pct = (kind: string) => {
    const xs = mocks.filter((m) => m.kind === kind).slice(0, recent).map((m) => {
      const s = m.score as { percent?: number; total?: number; max?: number } | null;
      return s?.percent ?? (s?.total !== undefined && s?.max ? (s.total / s.max) * 100 : null);
    }).filter((x): x is number => x !== null);
    return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
  };
  const a = pct("paper1"), b = pct("paper2");
  if (a === null && b === null) return null;
  const total = p1.weight * (a ?? 0) + p2.weight * (b ?? 0);
  const passP1 = a !== null && a >= p1.sectionalCutoffPercent;
  const passP2 = b !== null && b >= p2.sectionalCutoffPercent;
  const passAgg = total >= cfg.phase2.aggregateCutoffPercent;
  return { p1: a, p2: b, total, passP1, passP2, passAgg, passAll: passP1 && passP2 && passAgg, cutoffs: { p1: p1.sectionalCutoffPercent, p2: p2.sectionalCutoffPercent, aggregate: cfg.phase2.aggregateCutoffPercent } };
}
