/** Paper 1 mock: one essay, one précis, one comprehension under the configured time (SPEC §8.6). */
import "server-only";
import crypto from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { readExamConfig, paper } from "@/lib/exam-config";
import { submitWriting } from "@/lib/writing/service";
import type { User } from "@/lib/identity";

export async function createPaper1Mock(user: User) {
  const cfg = await readExamConfig();
  const p1 = paper(cfg, "paper1")!;
  const done = new Set((await db.select({ t: schema.writingSubmissions.taskId }).from(schema.writingSubmissions).where(eq(schema.writingSubmissions.userId, user.id))).map((r) => r.t));
  const pick = async (kind: string) => {
    const all = await db.select({ id: schema.writingTasks.id }).from(schema.writingTasks).where(eq(schema.writingTasks.kind, kind));
    const fresh = all.filter((t) => !done.has(t.id));
    const pool = fresh.length ? fresh : all;
    return pool.length ? pool[crypto.randomInt(pool.length)].id : null;
  };
  const ids = (await Promise.all(p1.sections.map((s) => pick(s.kind)))).filter((x): x is string => !!x);
  const id = crypto.randomUUID();
  await db.insert(schema.mocks).values({ id, userId: user.id, kind: "paper1", configSnapshot: { durationMinutes: p1.durationMinutes, sections: p1.sections, cutoff: p1.sectionalCutoffPercent }, questionIds: ids, answers: {} });
  return id;
}

export async function submitPaper1Mock(user: User, id: string, texts: Record<string, string>) {
  const m = await db.query.mocks.findFirst({ where: and(eq(schema.mocks.id, id), eq(schema.mocks.userId, user.id)) });
  if (!m) throw new Error("no such mock");
  if (m.submittedAt) return m;
  const snap = m.configSnapshot as { sections: { kind: string; marks: number }[]; cutoff: number };
  const tasks = await db.select().from(schema.writingTasks).where(inArray(schema.writingTasks.id, m.questionIds));
  const sections: { taskId: string; kind: string; submissionId: number; score: number | null; max: number; marks: number }[] = [];
  for (const t of tasks) {
    const text = (texts[t.id] ?? "").trim();
    const sec = snap.sections.find((s) => s.kind === t.kind);
    if (!sec) continue;
    if (!text) { sections.push({ taskId: t.id, kind: t.kind, submissionId: 0, score: 0, max: sec.marks, marks: sec.marks }); continue; }
    const r = await submitWriting(user, { taskId: t.id, text, wpm: null, parentId: null, clientId: `mock:${id}:${t.id}` });
    // Scale the rubric total to the configured marks for the section.
    const score = r.feedback ? (r.feedback.total / r.feedback.max) * sec.marks : null;
    sections.push({ taskId: t.id, kind: t.kind, submissionId: r.id, score, max: sec.marks, marks: sec.marks });
  }
  const graded = sections.every((s) => s.score !== null);
  const total = sections.reduce((a, s) => a + (s.score ?? 0), 0);
  const max = sections.reduce((a, s) => a + s.max, 0);
  const score = graded ? { total: Math.round(total * 10) / 10, max, percent: (total / max) * 100, passedCutoff: (total / max) * 100 >= snap.cutoff, sections } : { pending: true, max, sections };
  const [u] = await db.update(schema.mocks).set({ answers: texts, submittedAt: new Date(), score }).where(eq(schema.mocks.id, id)).returning();
  return u;
}

/** After self-grading the sections without an API key, the mock score is filled from the self-grades. */
export async function refreshPaper1Score(user: User, id: string) {
  const m = await db.query.mocks.findFirst({ where: and(eq(schema.mocks.id, id), eq(schema.mocks.userId, user.id)) });
  if (!m?.submittedAt) return m;
  const s = m.score as { sections: { submissionId: number; score: number | null; max: number }[]; max: number };
  const snap = m.configSnapshot as { cutoff: number };
  const subs = await db.select().from(schema.writingSubmissions).where(inArray(schema.writingSubmissions.id, s.sections.map((x) => x.submissionId).concat([-1])));
  const sections = s.sections.map((x) => {
    const sub = subs.find((y) => y.id === x.submissionId);
    const sc = sub?.scores as { total?: number; max?: number } | null;
    return { ...x, score: x.score ?? (sc?.total !== undefined && sc.max ? (sc.total / sc.max) * x.max : null) };
  });
  const graded = sections.every((x) => x.score !== null);
  const total = sections.reduce((a, x) => a + (x.score ?? 0), 0);
  const score = graded ? { total: Math.round(total * 10) / 10, max: s.max, percent: (total / s.max) * 100, passedCutoff: (total / s.max) * 100 >= snap.cutoff, sections } : { pending: true, max: s.max, sections };
  const [u] = await db.update(schema.mocks).set({ score }).where(eq(schema.mocks.id, id)).returning();
  return u;
}
