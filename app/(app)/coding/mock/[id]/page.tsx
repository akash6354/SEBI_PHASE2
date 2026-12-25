import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { and, eq, inArray } from "drizzle-orm";
import { requireUser } from "@/lib/identity";
import { db, schema } from "@/lib/db";
import { secondsSince } from "@/lib/mocks/exam-facts";
import { countsTowardMock } from "@/lib/mocks/coding-lock";

export const metadata = { title: "Coding mock" };

export default async function CodingMockPage({ params }: PageProps<"/coding/mock/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const m = await db.query.mocks.findFirst({ where: and(eq(schema.mocks.id, id), eq(schema.mocks.userId, user.id)) });
  if (!m || m.kind !== "coding") notFound();
  const problems = await db.select().from(schema.codingProblems).where(inArray(schema.codingProblems.id, m.questionIds));
  const snap = m.configSnapshot as { durationMinutes: number; requested: number };
  // Only submissions that arrived before the test locked count (older rows may predate the server-side lock).
  const lock = { startedAt: m.startedAt, submittedAt: m.submittedAt, durationMinutes: snap.durationMinutes };
  const subs = (await db.select().from(schema.codingSubmissions).where(and(eq(schema.codingSubmissions.userId, user.id), eq(schema.codingSubmissions.mockId, id))))
    .filter((s) => countsTowardMock(s.createdAt, lock));
  const over = secondsSince(m.startedAt) > snap.durationMinutes * 60;
  // A coding test that is still running happens only in the exam hall.
  if (!m.submittedAt && !over) redirect(`/exam/coding/${id}`);
  const solved = new Set(subs.filter((s) => s.verdict === "Accepted").map((s) => s.problemId));
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link href="/coding" className="text-sm text-muted-foreground hover:underline">← Coding</Link>
      <h1 className="text-3xl">Coding test result</h1>
      <p className="text-sm">
        You solved <b>{solved.size}</b> of {problems.length} problems in a {snap.durationMinutes}-minute test.
        {problems.length < snap.requested && <span className="text-muted-foreground"> The bank had {problems.length} of the {snap.requested} problems a full test uses.</span>}
      </p>
      <ul className="divide-y rounded-xl border">
        {problems.map((p) => {
          const mine = subs.filter((s) => s.problemId === p.id);
          return (
            <li key={p.id} className="flex items-center gap-3 px-4 py-3 text-sm">
              <Link className="font-medium hover:underline" href={`/coding/${p.id}`} title="Open the problem to practise it again">{p.title}</Link>
              <span className="rounded-full bg-muted px-2 text-xs">{p.difficulty}</span>
              <span className="ml-auto text-xs">{solved.has(p.id) ? <span className="text-ok">Accepted</span> : mine.length ? mine[mine.length - 1].verdict : "—"}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
