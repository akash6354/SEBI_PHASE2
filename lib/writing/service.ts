/** Writing Lab server logic: drafts, submissions, versions, grammar error log (SPEC §7). */
import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { getEnglish } from "./content";
import { runChecks, wordCount, type CheckResult } from "./checks";
import { gradeWriting, type Feedback } from "./grade";
import { readExamConfig } from "@/lib/exam-config";
import { AiRefusal } from "@/lib/ai";
import type { User } from "@/lib/identity";
import { evaluateTopic } from "@/lib/learner/topic";

/** A scored (or newly submitted) full task is Track E evidence for every topic it maps to (D-040). */
async function evaluateTaskTopics(user: User, nodeIds: string[]) {
  for (const n of nodeIds) await evaluateTopic(user, n);
}

export async function getTask(id: string) {
  return db.query.writingTasks.findFirst({ where: eq(schema.writingTasks.id, id) });
}

async function sectionCfg(kind: string) {
  const cfg = await readExamConfig();
  return cfg.phase2.papers.find((p) => p.id === "paper1")?.sections.find((s) => s.kind === kind);
}

export function checksSummary(c: CheckResult): string {
  return [
    `Words: ${c.wordCount}${c.target ? ` (target ${c.target})` : ""}${c.limit ? ` (limit ${c.limit})` : ""}`,
    c.compressionRatio !== undefined ? `Compression: ${Math.round(c.compressionRatio * 100)}% of passage` : "",
    c.titlePresent !== undefined ? `Title present: ${c.titlePresent ? "yes" : "no"}` : "",
    `Lifted 5+ word phrases: ${c.lifted.length}${c.lifted.length ? ` (${c.lifted.slice(0, 3).join(" | ")})` : ""}`,
    `Sentences over 35 words: ${c.longSentences.length}; passive constructions: ${c.passive.count}`,
  ].filter(Boolean).join("\n");
}

export async function computeChecks(task: NonNullable<Awaited<ReturnType<typeof getTask>>>, text: string): Promise<CheckResult> {
  const c = task.content as Record<string, unknown>;
  const kind = task.kind as "essay" | "precis" | "comprehension";
  const sec = await sectionCfg(kind);
  return runChecks({
    kind,
    text,
    source: kind === "precis" || kind === "comprehension" ? String(c.passage) : undefined,
    target: kind === "essay" ? sec?.wordTarget : undefined,
    limit: kind === "essay" ? sec?.wordLimit : undefined,
    compressionTarget: sec?.compressionTarget,
    requireTitle: kind === "precis",
  });
}

export async function saveDraft(user: User, taskId: string, text: string, clientId?: string) {
  const existing = await db.query.writingSubmissions.findFirst({
    where: and(eq(schema.writingSubmissions.userId, user.id), eq(schema.writingSubmissions.taskId, taskId), eq(schema.writingSubmissions.isDraft, true)),
  });
  if (existing) await db.update(schema.writingSubmissions).set({ text, wordCount: wordCount(text), createdAt: new Date() }).where(eq(schema.writingSubmissions.id, existing.id));
  else await db.insert(schema.writingSubmissions).values({ userId: user.id, taskId, text, wordCount: wordCount(text), isDraft: true, clientId });
}

export type SubmitResult = { id: number; version: number; checks: CheckResult; feedback: Feedback | null; aiError: string | null };

export async function submitWriting(user: User, p: { taskId: string; text: string; wpm: number | null; parentId: number | null; clientId?: string }): Promise<SubmitResult> {
  const task = await getTask(p.taskId);
  if (!task || task.kind === "drill") throw new Error("unknown task");
  if (p.clientId) {
    const dup = await db.query.writingSubmissions.findFirst({ where: and(eq(schema.writingSubmissions.userId, user.id), eq(schema.writingSubmissions.clientId, p.clientId), eq(schema.writingSubmissions.isDraft, false)) });
    if (dup) return { id: dup.id, version: dup.version, checks: dup.checks as CheckResult, feedback: (dup.feedback as Feedback) ?? null, aiError: null };
  }
  const checks = await computeChecks(task, p.text);
  const kind = task.kind as "essay" | "precis" | "comprehension";
  const rubric = getEnglish().rubrics.find((r) => r.kind === kind)!;
  let feedback: Feedback | null = null;
  let aiError: string | null = null;
  try {
    feedback = await gradeWriting({ kind, rubric, task: task.content as Record<string, unknown>, answer: p.text, checksSummary: checksSummary(checks) });
  } catch (e) {
    aiError = e instanceof AiRefusal ? "The AI grader declined this answer; use the rubric checklist." : `AI grading unavailable right now (${e instanceof Error ? e.message : e}). Use the rubric checklist.`;
  }
  const prev = await db.select({ v: schema.writingSubmissions.version }).from(schema.writingSubmissions)
    .where(and(eq(schema.writingSubmissions.userId, user.id), eq(schema.writingSubmissions.taskId, p.taskId), eq(schema.writingSubmissions.isDraft, false)))
    .orderBy(desc(schema.writingSubmissions.version)).limit(1);
  const version = (prev[0]?.v ?? 0) + 1;
  const [row] = await db.insert(schema.writingSubmissions).values({
    userId: user.id, taskId: p.taskId, text: p.text, wordCount: checks.wordCount, wpm: p.wpm, checks,
    feedback: feedback ?? null, scores: feedback ? { total: feedback.total, max: feedback.max, criteria: feedback.criteria } : null,
    version, parentSubmissionId: p.parentId, isDraft: false, clientId: p.clientId,
  }).returning({ id: schema.writingSubmissions.id });
  // Every correction feeds the grammar error log (and the "fix your own sentence" drills).
  if (feedback?.corrections.length)
    await db.insert(schema.grammarErrors).values(feedback.corrections.map((c) => ({ userId: user.id, category: c.category, original: c.original, corrected: c.corrected, submissionId: row.id })));
  await db.delete(schema.writingSubmissions).where(and(eq(schema.writingSubmissions.userId, user.id), eq(schema.writingSubmissions.taskId, p.taskId), eq(schema.writingSubmissions.isDraft, true)));
  await evaluateTaskTopics(user, task.nodeIds);
  return { id: row.id, version, checks, feedback, aiError };
}

/** Self-grading without an API key: the learner's rubric checklist scores become the submission's score. */
export async function saveSelfScores(user: User, submissionId: number, scores: Record<string, number>) {
  const s = await db.query.writingSubmissions.findFirst({ where: and(eq(schema.writingSubmissions.id, submissionId), eq(schema.writingSubmissions.userId, user.id)) });
  if (!s) return;
  const total = Object.values(scores).reduce((a, b) => a + (Number(b) || 0), 0);
  const task = await getTask(s.taskId);
  const max = task?.kind === "comprehension" ? (task.content as { questions: { marks: number }[] }).questions.reduce((a, q) => a + q.marks, 0) : 30;
  await db.update(schema.writingSubmissions).set({ scores: { total, max, self: true, criteria: scores } }).where(eq(schema.writingSubmissions.id, submissionId));
  if (task) await evaluateTaskTopics(user, task.nodeIds);
}

export async function history(user: User, taskId?: string) {
  return db.select().from(schema.writingSubmissions)
    .where(and(eq(schema.writingSubmissions.userId, user.id), eq(schema.writingSubmissions.isDraft, false), taskId ? eq(schema.writingSubmissions.taskId, taskId) : undefined))
    .orderBy(desc(schema.writingSubmissions.createdAt)).limit(200);
}
