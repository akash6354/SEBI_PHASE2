/**
 * In-memory copy of the metadata of every servable question (verified AND active), so picking the next question
 * does not re-read ~60k rows from Postgres each time. Content changes only through `npm run seed` (another process)
 * or admin status changes (this process), so the cache:
 *  - re-checks the servable row count at most every CHECK_MS and reloads when it differs;
 *  - is cleared at once by admin actions (invalidateQuestionCache);
 *  - is never trusted for serving: the picked question is always re-read with SERVABLE (see session.ts), so a stale
 *    entry can at worst cause one re-pick, never an unverified question on screen.
 */
import "server-only";
import { count } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import type { QuestionMeta } from "@/lib/engine/types";
import { SERVABLE, toMeta } from "./data";

export type QuestionIndex = {
  all: QuestionMeta[];
  byId: Map<string, QuestionMeta>;
  byNode: Map<string, QuestionMeta[]>;
  count: number;
};

const CHECK_MS = 15_000;
let index: Promise<QuestionIndex> | null = null;
let lastCheck = 0;

async function load(): Promise<QuestionIndex> {
  const rows = await db
    .select({
      id: schema.questions.id, groupId: schema.questions.groupId, nodeIds: schema.questions.nodeIds, type: schema.questions.type,
      difficulty: schema.questions.difficulty, language: schema.questions.language, subconceptTags: schema.questions.subconceptTags,
      misconceptionTargets: schema.questions.misconceptionTargets,
    })
    .from(schema.questions)
    .where(SERVABLE);
  const all = rows.map(toMeta);
  const byId = new Map(all.map((q) => [q.id, q]));
  const byNode = new Map<string, QuestionMeta[]>();
  for (const q of all) for (const n of q.nodeIds) {
    const list = byNode.get(n);
    if (list) list.push(q);
    else byNode.set(n, [q]);
  }
  return { all, byId, byNode, count: all.length };
}

async function servableCount(): Promise<number> {
  const [r] = await db.select({ n: count() }).from(schema.questions).where(SERVABLE);
  return Number(r?.n ?? 0);
}

/** The current index of servable question metadata (loads on first use). */
export async function questionIndex(): Promise<QuestionIndex> {
  const now = Date.now();
  if (index && now - lastCheck < CHECK_MS) return index;
  lastCheck = now;
  if (index) {
    try {
      const current = await index;
      if ((await servableCount()) === current.count) return index;
    } catch { /* a failed load: fall through and reload */ }
  }
  const fresh = load();
  index = fresh;
  fresh.catch(() => { if (index === fresh) index = null; });
  return fresh;
}

/** Drop the cache (after admin changes to question status, or when a picked question turned out not servable). */
export function invalidateQuestionCache() {
  index = null;
  lastCheck = 0;
}

/** Servable questions mapped to a node (metadata only). */
export async function servableForNode(nodeId: string): Promise<QuestionMeta[]> {
  return (await questionIndex()).byNode.get(nodeId) ?? [];
}
