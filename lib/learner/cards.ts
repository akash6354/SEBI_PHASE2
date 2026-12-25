/** Card-level spaced repetition (SPEC §6.8): flashcards and resolved doubts, scheduled with FSRS. */
import "server-only";
import { and, eq, inArray, lte } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { reviewCard, type GradeName, type StoredCard } from "@/lib/engine/fsrs";
import { allProgress, SERVABLE } from "./data";
import type { User } from "@/lib/identity";

export type ReviewCardView = { cardType: "flashcard" | "doubt"; refId: string; front: string; code: string | null; back: string; isNew: boolean; topic: string };

const NEW_PER_DAY = 20;

export async function dueCardViews(user: User, limit = 50): Promise<ReviewCardView[]> {
  const now = new Date();
  const due = await db.select().from(schema.cards).where(and(eq(schema.cards.userId, user.id), lte(schema.cards.dueAt, now))).limit(limit);
  const out: ReviewCardView[] = [];
  const fcIds = due.filter((c) => c.cardType === "flashcard").map((c) => c.refId);
  const dIds = due.filter((c) => c.cardType === "doubt").map((c) => Number(c.refId));
  const fcs = fcIds.length ? await db.select().from(schema.flashcards).where(inArray(schema.flashcards.id, fcIds)) : [];
  for (const f of fcs) out.push({ cardType: "flashcard", refId: f.id, front: f.front, code: null, back: f.back, isNew: false, topic: f.nodeId });
  if (dIds.length) {
    const ds = await db.select({ d: schema.doubts, q: schema.questions }).from(schema.doubts).innerJoin(schema.questions, eq(schema.doubts.questionId, schema.questions.id)).where(and(inArray(schema.doubts.id, dIds), SERVABLE));
    for (const { d, q } of ds) out.push({ cardType: "doubt", refId: String(d.id), front: q.stem, code: q.code, back: `${q.options.find((o) => o.isCorrect)?.text}\n\n${q.explanation}`, isNew: false, topic: d.nodeId });
  }
  // New flashcards from topics the learner has started.
  if (out.length < limit) {
    const prog = await allProgress(user.id);
    const started = [...prog.values()].filter((p) => p.state !== "not_started").map((p) => p.nodeId);
    if (started.length) {
      const have = new Set((await db.select({ r: schema.cards.refId }).from(schema.cards).where(and(eq(schema.cards.userId, user.id), eq(schema.cards.cardType, "flashcard")))).map((r) => r.r));
      const fresh = (await db.select().from(schema.flashcards).where(inArray(schema.flashcards.nodeId, started))).filter((f) => !have.has(f.id)).slice(0, Math.min(NEW_PER_DAY, limit - out.length));
      for (const f of fresh) out.push({ cardType: "flashcard", refId: f.id, front: f.front, code: null, back: f.back, isNew: true, topic: f.nodeId });
    }
  }
  return out;
}

export async function gradeCard(user: User, cardType: "flashcard" | "doubt", refId: string, grade: GradeName) {
  const existing = await db.query.cards.findFirst({ where: and(eq(schema.cards.userId, user.id), eq(schema.cards.cardType, cardType), eq(schema.cards.refId, refId)) });
  const r = await reviewCard((existing?.fsrs as StoredCard | undefined) ?? null, grade, new Date());
  if (existing) await db.update(schema.cards).set({ fsrs: r.card, dueAt: r.dueAt }).where(eq(schema.cards.id, existing.id));
  else await db.insert(schema.cards).values({ userId: user.id, cardType, refId, fsrs: r.card, dueAt: r.dueAt });
  return r.dueAt;
}
