/** Cross-topic views: recommendations, due reviews, weak topics, streaks. */
import "server-only";
import { and, eq, lte, sql as dsql } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { getSyllabus } from "@/lib/content/syllabus";
import { isReviewDue } from "@/lib/engine/state";
import { dayKey } from "@/lib/engine/doubts";
import { allProgress, settingsOf, stateOf } from "./data";
import type { User } from "@/lib/identity";

/** Learn path: syllabus order driven by prerequisites and weightage — a recommendation, never a lock. */
export async function recommendedNext(user: User, limit = 5) {
  const syl = getSyllabus();
  const settings = settingsOf(user);
  const progress = await allProgress(user.id);
  const st = (id: string) => stateOf(progress.get(id));
  const leaves = syl.leaves.filter((n) => (settings.showExtended || n.tier !== "extended") && n.track !== "eng");
  const ready = (id: string) => (syl.byId.get(id)?.prerequisites ?? []).every((p) => ["complete", "weak"].includes(st(p)) || !syl.byId.get(p)?.isLeaf);
  const scored = leaves
    .filter((n) => st(n.id) === "learning" || st(n.id) === "not_started")
    .map((n) => ({
      node: n,
      // In-progress topics first, then topics whose prerequisites are done, then by order and weight.
      score: (st(n.id) === "learning" ? 0 : 1000) + (ready(n.id) ? 0 : 500) + n.recommendedOrder - syl.effectiveWeight(n.id) * 50,
    }))
    .sort((a, b) => a.score - b.score);
  return scored.slice(0, limit).map((s) => ({ ...s.node, state: st(s.node.id), ready: ready(s.node.id) }));
}

export async function dueReviews(user: User) {
  const syl = getSyllabus();
  const progress = await allProgress(user.id);
  const now = new Date();
  return [...progress.values()]
    .filter((p) => isReviewDue(stateOf(p), p.dueAt, now))
    .map((p) => ({ nodeId: p.nodeId, title: syl.byId.get(p.nodeId)?.title ?? p.nodeId, dueAt: p.dueAt! }))
    .sort((a, b) => a.dueAt.getTime() - b.dueAt.getTime());
}

export async function weakTopics(user: User) {
  const syl = getSyllabus();
  const progress = await allProgress(user.id);
  return [...progress.values()]
    .filter((p) => p.state === "weak" || p.suspect)
    .map((p) => ({ nodeId: p.nodeId, title: syl.byId.get(p.nodeId)?.title ?? p.nodeId, weak: p.state === "weak", suspect: p.suspect, reasons: p.weakReasons ?? [], focus: p.weakFocus, since: p.stateChangedAt }));
}

export async function dueCards(user: User) {
  return db.select().from(schema.cards).where(and(eq(schema.cards.userId, user.id), lte(schema.cards.dueAt, new Date())));
}

/** Days with at least one attempt → current streak and a calendar heatmap. */
export async function activityByDay(user: User, days = 365) {
  const tz = settingsOf(user).timeZone;
  const rows = await db
    .select({ day: dsql<string>`to_char(${schema.attempts.createdAt} AT TIME ZONE ${tz}, 'YYYY-MM-DD')`, n: dsql<number>`count(*)::int` })
    .from(schema.attempts)
    .where(and(eq(schema.attempts.userId, user.id), dsql`${schema.attempts.createdAt} > now() - make_interval(days => ${days})`))
    .groupBy(dsql`1`);
  const map = new Map(rows.map((r) => [r.day, r.n]));
  let streak = 0;
  const d = new Date();
  if (!map.has(dayKey(d, tz))) d.setDate(d.getDate() - 1); // today not started yet: streak counts up to yesterday
  while (map.has(dayKey(d, tz))) { streak++; d.setDate(d.getDate() - 1); }
  return { map, streak };
}
