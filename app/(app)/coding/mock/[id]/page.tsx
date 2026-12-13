import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq, inArray } from "drizzle-orm";
import { requireUser } from "@/lib/identity";
import { db, schema } from "@/lib/db";

export const metadata = { title: "Coding mock" };

export default async function CodingMockPage({ params }: PageProps<"/coding/mock/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const m = await db.query.mocks.findFirst({ where: and(eq(schema.mocks.id, id), eq(schema.mocks.userId, user.id)) });
  if (!m || m.kind !== "coding") notFound();
  const problems = await db.select().from(schema.codingProblems).where(inArray(schema.codingProblems.id, m.questionIds));
  const subs = await db.select().from(schema.codingSubmissions).where(and(eq(schema.codingSubmissions.userId, user.id), eq(schema.codingSubmissions.mockId, id)));
  const snap = m.configSnapshot as { durationMinutes: number; requested: number };
  const ends = new Date(m.startedAt.getTime() + snap.durationMinutes * 60000);
  const over = Date.now() > ends.getTime();
  const solved = new Set(subs.filter((s) => s.verdict === "Accepted").map((s) => s.problemId));
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link href="/mock" className="text-sm text-muted-foreground hover:underline">← Mocks</Link>
      <h1 className="text-2xl font-semibold">Coding mock</h1>
      <p className="text-sm">
        {snap.durationMinutes} minutes · ends at {ends.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
        {over && <span className="text-bad"> (time is up)</span>} · {problems.length}{problems.length < snap.requested ? ` of ${snap.requested} (bank still small)` : ""} problems
      </p>
      <ul className="divide-y rounded-xl border">
        {problems.map((p) => {
          const mine = subs.filter((s) => s.problemId === p.id);
          return (
            <li key={p.id} className="flex items-center gap-3 px-4 py-3 text-sm">
              <Link className="font-medium hover:underline" href={`/coding/${p.id}?mock=${id}`}>{p.title}</Link>
              <span className="rounded-full bg-muted px-2 text-xs">{p.difficulty}</span>
              <span className="ml-auto text-xs">{solved.has(p.id) ? <span className="text-ok">Accepted</span> : mine.length ? mine[mine.length - 1].verdict : "—"}</span>
            </li>
          );
        })}
      </ul>
      <p className="text-sm">Solved: <b>{solved.size}</b> / {problems.length}</p>
    </div>
  );
}
