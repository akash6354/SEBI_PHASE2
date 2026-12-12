/** Records one answer and applies every consequence: seen set, doubts, resolution, cards, topic state. */
import "server-only";
import { and, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { getSyllabus } from "@/lib/content/syllabus";
import { doubtKindFor, resolveProgress, countsTowardResolution } from "@/lib/engine/doubts";
import { reviewCard, gradeFromAnswer, type StoredCard } from "@/lib/engine/fsrs";
import type { AttemptFact, AttemptMode } from "@/lib/engine/types";
import type { Difficulty, QuestionType } from "@/lib/content/schemas";
import { attemptFacts, settingsOf } from "./data";
import { evaluateTopic, fireEvent, type TopicChange } from "./topic";
import type { User } from "@/lib/identity";

export type AttemptInput = {
  clientId: string;
  questionId: string;
  chosenOption: string | null; // option id, null when skipped
  skipped: boolean;
  notSure: boolean;
  confidence: "sure" | "fifty" | "guess" | null;
  timeMs: number;
  mode: AttemptMode;
  sessionId: string | null;
  createdAt?: number; // client time (ms); offline attempts keep their real time
};

export type AttemptResult = {
  duplicate: boolean;
  isCorrect: boolean;
  correctOption: string;
  misconceptionTag: string | null;
  doubtId: number | null;
  resolvedDoubts: number[];
  doubtProgress: { doubtId: number; steps: number }[];
  changes: TopicChange[];
};

export async function recordAttempt(user: User, input: AttemptInput): Promise<AttemptResult> {
  const q = await db.query.questions.findFirst({ where: eq(schema.questions.id, input.questionId) });
  if (!q) throw new Error(`unknown question ${input.questionId}`);
  const correct = q.options.find((o) => o.isCorrect)!;
  const chosen = input.skipped ? null : q.options.find((o) => o.id === input.chosenOption) ?? null;
  const isCorrect = !input.skipped && chosen?.isCorrect === true; // graded on the server, never trusted from the client
  const misconceptionTag = chosen && !chosen.isCorrect ? chosen.misconceptionTag : null;
  const createdAt = input.createdAt ? new Date(Math.min(input.createdAt, Date.now())) : new Date();
  const syl = getSyllabus();
  const leafNodes = q.nodeIds.filter((n) => syl.byId.get(n)?.isLeaf);

  const [inserted] = await db
    .insert(schema.attempts)
    .values({
      userId: user.id, questionId: q.id, chosenOption: chosen?.id ?? null, isCorrect, skipped: input.skipped, notSure: input.notSure,
      confidence: input.confidence, timeMs: Math.max(0, Math.round(input.timeMs)), mode: input.mode, sessionId: input.sessionId,
      misconceptionTag, nodeIds: q.nodeIds, createdAt, clientId: input.clientId,
    })
    .onConflictDoNothing()
    .returning({ id: schema.attempts.id });

  const base = { isCorrect, correctOption: correct.id, misconceptionTag };
  if (!inserted) return { ...base, duplicate: true, doubtId: null, resolvedDoubts: [], doubtProgress: [], changes: [] };

  await db.insert(schema.seenInstances).values({ userId: user.id, questionId: q.id, firstSeenAt: createdAt }).onConflictDoNothing();

  const fact: AttemptFact = {
    questionId: q.id, groupId: q.groupId, nodeIds: q.nodeIds, type: q.type as QuestionType, difficulty: q.difficulty as Difficulty,
    language: q.language, subconceptTags: q.subconceptTags, misconceptionTargets: q.misconceptionTargets, isCorrect,
    skipped: input.skipped, notSure: input.notSure, misconceptionTag, mode: input.mode, sessionId: input.sessionId, createdAt,
  };

  // ---- doubts: create ----
  let doubtId: number | null = null;
  const kind = doubtKindFor(fact);
  if (kind) {
    const already = await db.query.doubts.findFirst({
      where: and(eq(schema.doubts.userId, user.id), eq(schema.doubts.questionId, q.id), eq(schema.doubts.status, "open")),
    });
    if (!already) {
      const [d] = await db
        .insert(schema.doubts)
        .values({
          userId: user.id, questionId: q.id, nodeId: leafNodes[0] ?? q.nodeIds[0], attemptClientId: input.clientId,
          chosenOption: chosen?.id ?? null, correctOption: correct.id, timeMs: input.timeMs, confidence: input.confidence,
          mode: input.mode, kind, misconceptionTag, createdAt,
        })
        .returning({ id: schema.doubts.id });
      doubtId = d.id;
    } else doubtId = already.id;
  }

  // ---- doubts: resolution (2 fresh variants, 2 different days) ----
  const resolvedDoubts: number[] = [];
  const doubtProgress: { doubtId: number; steps: number }[] = [];
  const settings = settingsOf(user);
  if (isCorrect && !input.notSure) {
    const candidates = await db
      .select({ d: schema.doubts, q: { groupId: schema.questions.groupId, type: schema.questions.type } })
      .from(schema.doubts)
      .innerJoin(schema.questions, eq(schema.doubts.questionId, schema.questions.id))
      .where(and(eq(schema.doubts.userId, user.id), eq(schema.doubts.status, "open"), inArray(schema.doubts.nodeId, q.nodeIds)));
    const relevant = candidates.filter(({ d, q: dq }) =>
      countsTowardResolution({ questionId: d.questionId, groupId: dq.groupId, nodeId: d.nodeId, type: dq.type, misconceptionTag: d.misconceptionTag, createdAt: d.createdAt }, fact),
    );
    if (relevant.length) {
      const facts = await attemptFacts(user.id);
      for (const { d, q: dq } of relevant) {
        const ref = { questionId: d.questionId, groupId: dq.groupId, nodeId: d.nodeId, type: dq.type, misconceptionTag: d.misconceptionTag, createdAt: d.createdAt };
        const pr = resolveProgress(ref, facts, { timeZone: settings.timeZone });
        await db.update(schema.doubts).set({ resolveProgress: pr.steps, ...(pr.resolved ? { status: "resolved", resolvedAt: createdAt } : {}) }).where(eq(schema.doubts.id, d.id));
        doubtProgress.push({ doubtId: d.id, steps: pr.steps.length });
        if (pr.resolved) {
          resolvedDoubts.push(d.id);
          // Resolved doubts become spaced-review cards (SPEC §6.6).
          const r = await reviewCard(null, "good", createdAt);
          await db.insert(schema.cards).values({ userId: user.id, cardType: "doubt", refId: String(d.id), fsrs: r.card, dueAt: r.dueAt }).onConflictDoNothing();
        }
      }
    }
  }

  // ---- doubt cards answered again in "doubts"/review practice update their schedule ----
  if (input.mode === "doubts") {
    const ds = await db.select({ id: schema.doubts.id }).from(schema.doubts).where(and(eq(schema.doubts.userId, user.id), eq(schema.doubts.questionId, q.id)));
    const cards = ds.length
      ? await db.select().from(schema.cards).where(and(eq(schema.cards.userId, user.id), eq(schema.cards.cardType, "doubt"), inArray(schema.cards.refId, ds.map((d) => String(d.id)))))
      : [];
    for (const c of cards) {
      const r = await reviewCard(c.fsrs as StoredCard, gradeFromAnswer(isCorrect, input.confidence), createdAt);
      await db.update(schema.cards).set({ fsrs: r.card, dueAt: r.dueAt }).where(eq(schema.cards.id, c.id));
    }
  }

  // ---- topic state ----
  const changes: TopicChange[] = [];
  for (const nodeId of leafNodes) {
    const c = await fireEvent(user, nodeId, { type: "attempted" }, createdAt);
    if (c) changes.push(c);
    changes.push(...(await evaluateTopic(user, nodeId, { latest: fact, now: createdAt })));
  }

  return { ...base, duplicate: false, doubtId, resolvedDoubts, doubtProgress, changes };
}
