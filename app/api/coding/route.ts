import crypto from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import { apiUser } from "@/lib/identity";
import { db, schema } from "@/lib/db";
import { judge } from "@/lib/coding/judge";
import { readExamConfig } from "@/lib/exam-config";
import type { Lang } from "@/lib/runner/piston";

export async function POST(req: Request) {
  const user = await apiUser();
  if (!user) return Response.json({ error: "no user" }, { status: 401 });
  const b = (await req.json()) as { action: "run" | "submit" | "mock" | "finish"; problemId?: string; lang?: Lang; code?: string; mockId?: string };
  if (b.action === "mock") {
    const cfg = await readExamConfig();
    const f = cfg.mockFormats.coding as { durationMinutes?: number; problems?: number; difficultyMix?: Record<string, number> };
    const all = await db.select({ id: schema.codingProblems.id, difficulty: schema.codingProblems.difficulty }).from(schema.codingProblems).where(eq(schema.codingProblems.verified, true));
    const picked: string[] = [];
    for (const [d, n] of Object.entries(f.difficultyMix ?? {})) {
      const pool = all.filter((p) => p.difficulty === d && !picked.includes(p.id)).sort(() => Math.random() - 0.5);
      picked.push(...pool.slice(0, n).map((p) => p.id));
    }
    // Fill up from any difficulty while the bank is small.
    for (const p of all.sort(() => Math.random() - 0.5)) if (picked.length < (f.problems ?? 5) && !picked.includes(p.id)) picked.push(p.id);
    const id = crypto.randomUUID();
    await db.insert(schema.mocks).values({ id, userId: user.id, kind: "coding", configSnapshot: { durationMinutes: f.durationMinutes ?? 180, requested: f.problems ?? 5 }, questionIds: picked, answers: {} });
    return Response.json({ id });
  }
  if (b.action === "finish") {
    // Ends a coding mock: the result page opens and later submissions no longer count towards it.
    await db.update(schema.mocks).set({ submittedAt: new Date() })
      .where(and(eq(schema.mocks.id, b.mockId ?? ""), eq(schema.mocks.userId, user.id), eq(schema.mocks.kind, "coding")));
    return Response.json({ ok: true });
  }
  const p = await db.query.codingProblems.findFirst({ where: eq(schema.codingProblems.id, b.problemId ?? "") });
  if (!p || !b.lang || typeof b.code !== "string") return Response.json({ error: "bad request" }, { status: 400 });
  if (b.action === "run") {
    const r = await judge({ lang: b.lang, code: b.code, tests: p.samples, timeLimitMs: p.timeLimitMs, memoryLimitMb: p.memoryLimitMb, revealInputs: true });
    return Response.json(r);
  }
  const r = await judge({ lang: b.lang, code: b.code, tests: [...p.samples, ...p.hiddenTests], timeLimitMs: p.timeLimitMs, memoryLimitMb: p.memoryLimitMb });
  await db.insert(schema.codingSubmissions).values({ userId: user.id, problemId: p.id, language: b.lang, code: b.code, verdict: r.verdict, details: r, mockId: b.mockId ?? null });
  if (b.mockId) {
    const m = await db.query.mocks.findFirst({ where: and(eq(schema.mocks.id, b.mockId), eq(schema.mocks.userId, user.id)) });
    if (m && !m.submittedAt) {
      const subs = await db.select().from(schema.codingSubmissions).where(and(eq(schema.codingSubmissions.userId, user.id), eq(schema.codingSubmissions.mockId, b.mockId), inArray(schema.codingSubmissions.problemId, m.questionIds)));
      const solved = new Set(subs.filter((s) => s.verdict === "Accepted").map((s) => s.problemId));
      await db.update(schema.mocks).set({ score: { solved: solved.size, total: m.questionIds.length, percent: (solved.size / Math.max(1, m.questionIds.length)) * 100 } }).where(eq(schema.mocks.id, b.mockId));
    }
  }
  return Response.json(r);
}
