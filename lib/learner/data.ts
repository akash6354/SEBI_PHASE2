/** Data access for the learning engine: loads facts, questions and progress for one user. */
import "server-only";
import { and, eq, inArray, sql as dsql, desc } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { resolveSettings, type UserSettings } from "@/lib/settings";
import type { AttemptFact, QuestionMeta, TopicState, AttemptMode } from "@/lib/engine/types";
import type { Difficulty, QuestionType } from "@/lib/content/schemas";
import type { User } from "@/lib/identity";

export function settingsOf(user: Pick<User, "settings">): UserSettings & { timeZone: string } {
  const s = resolveSettings(user.settings);
  const tz = (user.settings as { timeZone?: string })?.timeZone ?? "Asia/Kolkata";
  return { ...s, timeZone: tz };
}

export const SERVABLE = and(eq(schema.questions.verified, true), eq(schema.questions.status, "active"));

export function toMeta(q: Pick<typeof schema.questions.$inferSelect, "id" | "groupId" | "nodeIds" | "type" | "difficulty" | "language" | "subconceptTags" | "misconceptionTargets">): QuestionMeta {
  return {
    id: q.id, groupId: q.groupId, nodeIds: q.nodeIds, type: q.type as QuestionType, difficulty: q.difficulty as Difficulty,
    language: q.language, subconceptTags: q.subconceptTags, misconceptionTargets: q.misconceptionTargets,
  };
}

/** Verified, active questions mapped to a node (metadata only). */
export async function servableQuestionsForNode(nodeId: string): Promise<QuestionMeta[]> {
  const rows = await db
    .select({
      id: schema.questions.id, groupId: schema.questions.groupId, nodeIds: schema.questions.nodeIds, type: schema.questions.type,
      difficulty: schema.questions.difficulty, language: schema.questions.language, subconceptTags: schema.questions.subconceptTags,
      misconceptionTargets: schema.questions.misconceptionTargets,
    })
    .from(schema.questions)
    .where(and(SERVABLE, dsql`${nodeId} = ANY(${schema.questions.nodeIds})`));
  return rows.map(toMeta);
}

/** The user's attempts joined with question metadata, optionally restricted to a node. */
export async function attemptFacts(userId: number, nodeId?: string): Promise<AttemptFact[]> {
  const rows = await db
    .select({
      a: schema.attempts,
      q: {
        groupId: schema.questions.groupId, nodeIds: schema.questions.nodeIds, type: schema.questions.type, difficulty: schema.questions.difficulty,
        language: schema.questions.language, subconceptTags: schema.questions.subconceptTags, misconceptionTargets: schema.questions.misconceptionTargets,
      },
    })
    .from(schema.attempts)
    .innerJoin(schema.questions, eq(schema.attempts.questionId, schema.questions.id))
    .where(and(eq(schema.attempts.userId, userId), nodeId ? dsql`${nodeId} = ANY(${schema.questions.nodeIds})` : undefined))
    .orderBy(schema.attempts.createdAt);
  return rows.map(({ a, q }) => ({
    questionId: a.questionId, groupId: q.groupId, nodeIds: q.nodeIds, type: q.type as QuestionType, difficulty: q.difficulty as Difficulty,
    language: q.language, subconceptTags: q.subconceptTags, misconceptionTargets: q.misconceptionTargets,
    isCorrect: a.isCorrect, skipped: a.skipped, notSure: a.notSure, misconceptionTag: a.misconceptionTag,
    mode: a.mode as AttemptMode, sessionId: a.sessionId, createdAt: a.createdAt, confidence: a.confidence, timeMs: a.timeMs,
  }));
}

export type Progress = typeof schema.topicProgress.$inferSelect;

export async function getProgress(userId: number, nodeId: string): Promise<Progress> {
  const row = await db.query.topicProgress.findFirst({ where: and(eq(schema.topicProgress.userId, userId), eq(schema.topicProgress.nodeId, nodeId)) });
  if (row) return row;
  const [created] = await db.insert(schema.topicProgress).values({ userId, nodeId }).onConflictDoNothing().returning();
  return created ?? (await db.query.topicProgress.findFirst({ where: and(eq(schema.topicProgress.userId, userId), eq(schema.topicProgress.nodeId, nodeId)) }))!;
}

export async function allProgress(userId: number): Promise<Map<string, Progress>> {
  const rows = await db.select().from(schema.topicProgress).where(eq(schema.topicProgress.userId, userId));
  return new Map(rows.map((r) => [r.nodeId, r]));
}

export async function saveProgress(userId: number, nodeId: string, patch: Partial<typeof schema.topicProgress.$inferInsert>) {
  await db
    .insert(schema.topicProgress)
    .values({ userId, nodeId, ...patch, updatedAt: new Date() })
    .onConflictDoUpdate({ target: [schema.topicProgress.userId, schema.topicProgress.nodeId], set: { ...patch, updatedAt: new Date() } });
}

export async function seenQuestionIds(userId: number, ids?: string[]): Promise<Set<string>> {
  const rows = await db
    .select({ id: schema.seenInstances.questionId })
    .from(schema.seenInstances)
    .where(and(eq(schema.seenInstances.userId, userId), ids && ids.length ? inArray(schema.seenInstances.questionId, ids) : undefined));
  return new Set(rows.map((r) => r.id));
}

export async function openDoubts(userId: number, nodeId?: string) {
  return db
    .select()
    .from(schema.doubts)
    .where(and(eq(schema.doubts.userId, userId), eq(schema.doubts.status, "open"), nodeId ? eq(schema.doubts.nodeId, nodeId) : undefined))
    .orderBy(desc(schema.doubts.createdAt));
}

export function stateOf(p: Progress | undefined): TopicState {
  return (p?.state as TopicState) ?? "not_started";
}
