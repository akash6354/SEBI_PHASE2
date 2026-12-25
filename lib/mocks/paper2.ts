/** Paper 2 mock exams and weekly tests in the configured format (SPEC §3, §8.6). */
import "server-only";
import crypto from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { getSyllabus } from "@/lib/content/syllabus";
import { MCQ_TYPES } from "@/lib/content/schemas";
import { readExamConfig, paper } from "@/lib/exam-config";
import { SERVABLE, settingsOf, seenQuestionIds } from "@/lib/learner/data";
import { recordAttempt } from "@/lib/learner/record";
import { serveQuestion, type SessionState } from "@/lib/learner/session";
import type { User } from "@/lib/identity";

export type MockAnswer = { option: string | null; marked: boolean; timeMs: number; confidence?: string | null };
export type MockScore = {
  correct: number; wrong: number; skipped: number; marks: number; maxMarks: number; percent: number;
  negative: number; cutoffPercent: number; passedCutoff: boolean;
};

/** Picks questions by syllabus weightage (track weight × node weight), preferring unseen ones. */
async function pickQuestions(user: User, n: number): Promise<string[]> {
  const cfg = await readExamConfig();
  const p2 = paper(cfg, "paper2");
  const weights = (p2?.syllabusWeightage ?? { ds: 0.4, algo: 0.3, oop: 0.2, str: 0.1 }) as Record<string, number>;
  const settings = settingsOf(user);
  const syl = getSyllabus();
  const rows = await db.select({ id: schema.questions.id, groupId: schema.questions.groupId, nodeIds: schema.questions.nodeIds, language: schema.questions.language })
    .from(schema.questions).where(and(SERVABLE, inArray(schema.questions.type, MCQ_TYPES)));
  const eligible = rows.filter((r) => (r.language === null || settings.preferredLanguages.includes(r.language as never)) && syl.byId.get(r.nodeIds[0])?.track !== "eng" && syl.byId.get(r.nodeIds[0])?.tier !== "extended");
  const seen = await seenQuestionIds(user.id, eligible.map((r) => r.id));
  // One row per group (a random preferred-language variant), unseen groups first.
  const byGroup = new Map<string, typeof eligible>();
  for (const r of eligible) byGroup.set(r.groupId, [...(byGroup.get(r.groupId) ?? []), r]);
  const groups = [...byGroup.values()].map((vs) => vs[crypto.randomInt(vs.length)]);
  const score = (r: (typeof groups)[number]) => {
    const track = syl.trackOf(r.nodeIds[0]);
    // Language-core questions support every track; give them a modest share.
    const w = (weights[track] ?? 0.08) * syl.effectiveWeight(r.nodeIds[0]);
    return (seen.has(r.id) ? 0.2 : 1) * w * (0.5 + Math.random());
  };
  // Weighted sampling without replacement.
  const pool = groups.map((g) => ({ g, k: Math.pow(Math.random(), 1 / Math.max(1e-6, score(g))) }));
  pool.sort((a, b) => b.k - a.k);
  return pool.slice(0, n).map((x) => x.g.id);
}

export async function createPaper2Mock(user: User, kind: "paper2" | "weekly") {
  const cfg = await readExamConfig();
  const p2 = paper(cfg, "paper2")!;
  const sec = p2.sections.find((s) => s.kind === "mcq") ?? p2.sections[0];
  const n = kind === "weekly" ? cfg.weeklyTest.questions : sec.questions ?? 100;
  const duration = kind === "weekly" ? cfg.weeklyTest.durationMinutes : p2.durationMinutes;
  const ids = await pickQuestions(user, n);
  const id = crypto.randomUUID();
  const snapshot = {
    kind, questions: ids.length, requested: n, durationMinutes: duration, marksPerQuestion: sec.marksPerQuestion ?? 1,
    negativeMarking: sec.negativeMarking ?? 0, sectionalCutoffPercent: p2.sectionalCutoffPercent, format: cfg.activeMockFormat,
  };
  await db.insert(schema.mocks).values({ id, userId: user.id, kind, configSnapshot: snapshot, questionIds: ids, answers: {} });
  return id;
}

export async function getMock(user: User, id: string) {
  return db.query.mocks.findFirst({ where: and(eq(schema.mocks.id, id), eq(schema.mocks.userId, user.id)) });
}

/**
 * All questions of a mock, for the exam UI (answers hidden until submit). A question retired after the paper was
 * set is dropped, here and in scoring, the way an exam body drops a faulty question.
 */
export async function mockQuestions(mockId: string, ids: string[], reveal: boolean) {
  const rows = await db.select().from(schema.questions).where(and(inArray(schema.questions.id, ids), SERVABLE));
  const byId = new Map(rows.map((r) => [r.id, r]));
  const fake: SessionState = { mode: "mock", title: "", target: ids.length, served: [], answers: [], requeue: [], current: null, finished: false };
  const out = [];
  for (const [i, id] of ids.entries()) {
    const r = byId.get(id);
    if (!r) continue;
    const s = await serveQuestion(mockId, { ...fake, answers: new Array(i).fill(null) as never }, r);
    out.push(reveal ? s : { ...s, correctOption: "", feedback: {}, explanation: "" });
  }
  return out;
}

export async function saveMockAnswers(user: User, id: string, answers: Record<string, MockAnswer>) {
  const m = await getMock(user, id);
  if (!m || m.submittedAt) return;
  await db.update(schema.mocks).set({ answers }).where(eq(schema.mocks.id, id));
}

export async function submitPaper2Mock(user: User, id: string, answers: Record<string, MockAnswer>) {
  const m = await getMock(user, id);
  if (!m) throw new Error("no such mock");
  if (m.submittedAt) return m;
  const snap = m.configSnapshot as { marksPerQuestion: number; negativeMarking: number; sectionalCutoffPercent: number };
  const rows = await db.select().from(schema.questions).where(and(inArray(schema.questions.id, m.questionIds), SERVABLE));
  const syl = getSyllabus();
  let correct = 0, wrong = 0, skipped = 0;
  const perNode = new Map<string, { n: number; correct: number }>();
  const perMis = new Map<string, number>();
  const times: { id: string; timeMs: number; correct: boolean | null }[] = [];
  for (const q of rows) {
    const a = answers[q.id];
    const chosen = a?.option ?? null;
    const ok = chosen !== null && q.options.find((o) => o.id === chosen)?.isCorrect === true;
    if (chosen === null) skipped++; else if (ok) correct++; else wrong++;
    const node = q.nodeIds[0];
    const pn = perNode.get(node) ?? { n: 0, correct: 0 };
    pn.n++; if (ok) pn.correct++;
    perNode.set(node, pn);
    const mis = chosen && !ok ? q.options.find((o) => o.id === chosen)?.misconceptionTag : null;
    if (mis) perMis.set(mis, (perMis.get(mis) ?? 0) + 1);
    times.push({ id: q.id, timeMs: a?.timeMs ?? 0, correct: chosen === null ? null : ok });
    // Mock answers feed the same engine: wrong/skipped answers become doubts (mode "mock").
    await recordAttempt(user, {
      clientId: `mock:${id}:${q.id}`, questionId: q.id, chosenOption: chosen, skipped: chosen === null, notSure: false,
      confidence: (a?.confidence as "sure" | "fifty" | "guess" | null) ?? null, timeMs: a?.timeMs ?? 0, mode: "mock", sessionId: null,
    });
  }
  const maxMarks = rows.length * snap.marksPerQuestion;
  const negative = wrong * snap.negativeMarking;
  const marks = correct * snap.marksPerQuestion - negative;
  const percent = maxMarks ? (marks / maxMarks) * 100 : 0;
  const score: MockScore = { correct, wrong, skipped, marks, maxMarks, percent, negative, cutoffPercent: snap.sectionalCutoffPercent, passedCutoff: percent >= snap.sectionalCutoffPercent };
  const weakNodes = [...perNode.entries()]
    .map(([node, v]) => ({ node, title: syl.byId.get(node)?.title ?? node, n: v.n, accuracy: v.correct / v.n, weight: syl.effectiveWeight(node) }))
    .sort((a, b) => (a.accuracy - b.accuracy) || (b.weight - a.weight));
  const analysis = {
    byNode: weakNodes,
    recommended: weakNodes.filter((w) => w.accuracy < 0.7).slice(0, 8),
    misconceptions: [...perMis.entries()].sort((a, b) => b[1] - a[1]).map(([tag, n]) => ({ tag, title: syl.misconceptions.get(tag)?.title ?? tag, n })),
    times,
    avgTimeMs: times.length ? times.reduce((s, t) => s + t.timeMs, 0) / times.length : 0,
  };
  const [updated] = await db.update(schema.mocks).set({ answers, submittedAt: new Date(), score, analysis }).where(eq(schema.mocks.id, id)).returning();
  return updated;
}
