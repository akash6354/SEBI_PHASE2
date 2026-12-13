import Link from "next/link";
import { inArray } from "drizzle-orm";
import { requireUser } from "@/lib/identity";
import { db, schema } from "@/lib/db";
import { refreshPaper1Score } from "@/lib/mocks/paper1";
import { Paper1Exam, StartPaper1 } from "./paper1-exam";

export const metadata = { title: "Paper 1 mock" };

export default async function Paper1MockPage({ searchParams }: PageProps<"/mock/paper1">) {
  const user = await requireUser();
  const sp = await searchParams;
  const id = typeof sp.id === "string" ? sp.id : null;
  if (!id) return <StartPaper1 />;
  const m = await refreshPaper1Score(user, id);
  if (!m) return <p>Mock not found.</p>;
  const tasks = await db.select().from(schema.writingTasks).where(inArray(schema.writingTasks.id, m.questionIds));
  const snap = m.configSnapshot as { durationMinutes: number; sections: { kind: string; title: string; marks: number; suggestedMinutes?: number }[] };
  if (!m.submittedAt) {
    const left = Math.max(0, Math.round(snap.durationMinutes * 60 - (Date.now() - m.startedAt.getTime()) / 1000));
    return <Paper1Exam id={id} secondsLeft={left} sections={snap.sections} tasks={tasks.map((t) => ({ id: t.id, kind: t.kind, content: t.content }))} />;
  }
  const s = m.score as { total?: number; max: number; percent?: number; pending?: boolean; passedCutoff?: boolean; sections: { taskId: string; kind: string; submissionId: number; score: number | null; max: number }[] };
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link href="/mock" className="text-sm text-muted-foreground hover:underline">← Mocks</Link>
      <h1 className="text-2xl font-semibold">Paper 1 mock — result</h1>
      {s.pending ? <p className="rounded-lg bg-warn/10 p-3 text-sm">Self-grade each section (no API key), then reload this page for the total.</p>
        : <p className="text-3xl font-semibold">{s.total} / {s.max} <span className={s.passedCutoff ? "text-base text-ok" : "text-base text-bad"}>({s.percent?.toFixed(1)}% · {s.passedCutoff ? "cutoff cleared" : "below cutoff"})</span></p>}
      <ul className="divide-y rounded-xl border">
        {s.sections.map((x) => (
          <li key={x.taskId} className="flex items-center gap-3 px-4 py-3 text-sm">
            <span className="w-28 font-medium capitalize">{x.kind}</span>
            <span>{x.score !== null ? `${x.score.toFixed(1)} / ${x.max}` : "not graded"}</span>
            {x.submissionId ? <Link className="ml-auto text-primary underline" href={`/writing/task/${x.taskId}?view=${x.submissionId}`}>Feedback{x.score === null ? " & self-grade" : ""} · rewrite</Link> : <span className="ml-auto text-muted-foreground">not attempted</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
