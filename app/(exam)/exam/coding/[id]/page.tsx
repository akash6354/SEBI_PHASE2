import { notFound, redirect } from "next/navigation";
import { and, eq, inArray } from "drizzle-orm";
import { requireUser } from "@/lib/identity";
import { db, schema } from "@/lib/db";
import { settingsOf } from "@/lib/learner/data";
import { readExamConfig } from "@/lib/exam-config";
import { secondsSince } from "@/lib/mocks/exam-facts";
import { CodingHall } from "@/components/exam/coding-hall";

export const metadata = { title: "Coding test" };

export default async function CodingExamPage({ params }: PageProps<"/exam/coding/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const m = await db.query.mocks.findFirst({ where: and(eq(schema.mocks.id, id), eq(schema.mocks.userId, user.id)) });
  if (!m || m.kind !== "coding") notFound();
  const snap = m.configSnapshot as { durationMinutes: number; requested: number };
  const left = Math.floor(snap.durationMinutes * 60 - secondsSince(m.startedAt));
  if (m.submittedAt || left <= 0) redirect(`/coding/mock/${id}`);

  const rows = await db.select().from(schema.codingProblems).where(inArray(schema.codingProblems.id, m.questionIds));
  const order = new Map(m.questionIds.map((q, i) => [q, i]));
  rows.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
  const subs = await db.select({ problemId: schema.codingSubmissions.problemId, verdict: schema.codingSubmissions.verdict })
    .from(schema.codingSubmissions)
    .where(and(eq(schema.codingSubmissions.userId, user.id), eq(schema.codingSubmissions.mockId, id)));
  const verdicts: Record<string, string> = {};
  for (const s of subs) if (verdicts[s.problemId] !== "Accepted") verdicts[s.problemId] = s.verdict;
  const cfg = await readExamConfig();

  return (
    <CodingHall
      id={id}
      examName={cfg.examName}
      username={user.username}
      secondsLeft={left}
      defaultLang={settingsOf(user).preferredLanguages[0] ?? "python"}
      initialVerdicts={verdicts}
      problems={rows.map((p) => ({ id: p.id, title: p.title, difficulty: p.difficulty, statement: p.statement, constraints: p.constraints, samples: p.samples, starter: p.starter, timeLimitMs: p.timeLimitMs, hidden: p.hiddenTests.length }))}
    />
  );
}
