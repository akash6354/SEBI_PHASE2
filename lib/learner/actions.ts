/** Shared handlers used by API routes and by the offline sync endpoint. */
import "server-only";
import { and, eq, sql as dsql } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { recordAttempt, type AttemptInput } from "./record";
import { onAnswered } from "./session";
import { fireEvent, evaluateTopic } from "./topic";
import { getProgress, saveProgress } from "./data";
import type { User } from "@/lib/identity";
import { invalidateQuestionCache } from "./question-cache";

export async function submitAttempt(user: User, input: AttemptInput) {
  const result = await recordAttempt(user, input);
  const state = input.sessionId
    ? await onAnswered(user, input.sessionId, { clientId: input.clientId, questionId: input.questionId, isCorrect: result.isCorrect, skipped: input.skipped, misconceptionTag: result.misconceptionTag })
    : null;
  return {
    result,
    session: state ? { answered: state.answers.length, target: state.target, finished: state.finished, outcome: state.outcome ?? null } : null,
  };
}

export async function markLessonProgress(user: User, nodeId: string, p: { sectionId?: string; exampleId?: string }) {
  const prog = await getProgress(user.id, nodeId);
  const lp = prog.lessonProgress ?? { sectionsOpened: [], examplesStepped: [] };
  const next = {
    sectionsOpened: p.sectionId && !lp.sectionsOpened.includes(p.sectionId) ? [...lp.sectionsOpened, p.sectionId] : lp.sectionsOpened,
    examplesStepped: p.exampleId && !lp.examplesStepped.includes(p.exampleId) ? [...lp.examplesStepped, p.exampleId] : lp.examplesStepped,
  };
  if (next.sectionsOpened === lp.sectionsOpened && next.examplesStepped === lp.examplesStepped) return [];
  await saveProgress(user.id, nodeId, { lessonProgress: next });
  const changes = [];
  const c = await fireEvent(user, nodeId, { type: "lesson_opened" });
  if (c) changes.push(c);
  changes.push(...(await evaluateTopic(user, nodeId)));
  return changes;
}

export async function updateDoubt(user: User, id: number, patch: { userReason?: string | null; notes?: string; aiThread?: { role: "user" | "assistant"; content: string }[] }) {
  await db
    .update(schema.doubts)
    .set({
      ...(patch.userReason !== undefined ? { userReason: patch.userReason } : {}),
      ...(patch.notes !== undefined ? { notes: patch.notes } : {}),
      ...(patch.aiThread !== undefined ? { aiThread: patch.aiThread } : {}),
    })
    .where(and(eq(schema.doubts.id, id), eq(schema.doubts.userId, user.id)));
}

/** "Report issue": the question is hidden from practice until reviewed in /admin (SPEC §9.7). */
export async function reportIssue(user: User | null, questionId: string, kind: string, note: string) {
  await db.insert(schema.issueReports).values({ questionId, userId: user?.id ?? null, kind, note });
  // Hide every language variant of the question group.
  const q = await db.query.questions.findFirst({ where: eq(schema.questions.id, questionId) });
  if (q) {
    await db.update(schema.questions).set({ status: "hidden" }).where(and(eq(schema.questions.groupId, q.groupId), dsql`${schema.questions.status} = 'active'`));
    invalidateQuestionCache();
  }
}
