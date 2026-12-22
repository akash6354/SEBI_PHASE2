import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/identity";
import { getMock, mockQuestions, type MockAnswer, type MockScore } from "@/lib/mocks/paper2";
import { cn } from "@/lib/utils";
import { ExplanationText } from "@/components/explanation-text";

export const metadata = { title: "Mock exam" };

type Analysis = {
  byNode: { node: string; title: string; n: number; accuracy: number }[];
  recommended: { node: string; title: string; n: number; accuracy: number }[];
  misconceptions: { tag: string; title: string; n: number }[];
  times: { id: string; timeMs: number; correct: boolean | null }[];
  avgTimeMs: number;
};

export default async function MockPage({ params }: PageProps<"/mock/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const m = await getMock(user, id);
  if (!m || m.kind === "paper1") notFound();
  const snap = m.configSnapshot as { durationMinutes: number; marksPerQuestion: number; negativeMarking: number; kind: string; requested: number; questions: number };
  // A running attempt lives in the exam hall (no app navigation).
  if (!m.submittedAt) redirect(`/exam/${id}`);
  const s = m.score as MockScore;
  const a = m.analysis as Analysis;
  const qs = await mockQuestions(id, m.questionIds, true);
  const ans = m.answers as Record<string, MockAnswer>;
  const timeById = new Map(a.times.map((t) => [t.id, t]));
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <Link href="/mock" className="text-sm text-muted-foreground hover:text-foreground">← Mock tests</Link>
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <h1 className="text-3xl">{snap.kind === "weekly" ? "Weekly test" : "Paper 2"} result</h1>
          <p className="mt-1 text-muted-foreground">{m.startedAt.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</p>
        </div>
        <Link href={`/exam/start?kind=${snap.kind === "weekly" ? "weekly" : "paper2"}`} className="ml-auto inline-flex h-9 items-center rounded-md bg-secondary px-4 text-sm font-medium hover:bg-accent">Take another</Link>
      </div>
      {snap.questions < snap.requested && <p className="rounded-lg bg-warn/10 p-2 text-sm text-warn">Only {snap.questions} verified questions were available for this mock (the configured format asks for {snap.requested}). The bank grows as content is added.</p>}
      <div className="grid gap-3 rounded-lg bg-card p-5 sm:grid-cols-[1.4fr_repeat(4,1fr)]">
        <div>
          <p className="text-sm text-muted-foreground">Score</p>
          <p className={cn("text-3xl font-semibold tabular-nums", s.passedCutoff ? "text-ok" : "text-bad")}>{s.percent.toFixed(1)}%</p>
          <p className="text-sm text-muted-foreground">{s.marks.toFixed(2)} of {s.maxMarks} marks. {s.passedCutoff ? `Clears the ${s.cutoffPercent}% cutoff.` : `The cutoff is ${s.cutoffPercent}%.`}</p>
        </div>
        <Stat label="Correct" value={String(s.correct)} tone="text-ok" />
        <Stat label="Wrong" value={String(s.wrong)} tone="text-bad" sub={`−${s.negative.toFixed(2)} marks`} />
        <Stat label="Skipped" value={String(s.skipped)} />
        <Stat label="Time per question" value={`${Math.round(a.avgTimeMs / 1000)} s`} />
      </div>
      {a.recommended.length > 0 && (
        <section>
          <h2 className="mb-2 text-xl font-semibold">Revise these topics</h2>
          <ul className="divide-y overflow-hidden rounded-lg bg-card text-sm">
            {a.recommended.map((r) => (
              <li key={r.node}>
                <Link className="flex items-center gap-3 px-5 py-2.5 hover:bg-muted/50" href={`/topic/${r.node}`}>
                  <span className="min-w-0 flex-1 truncate">{r.title}</span>
                  <span className="shrink-0 tabular-nums text-muted-foreground">{Math.round(r.accuracy * r.n)} of {r.n} right</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {a.misconceptions.length > 0 && (
        <section>
          <h2 className="mb-2 text-xl font-semibold">Why answers went wrong</h2>
          <ul className="flex flex-wrap gap-2 text-sm">{a.misconceptions.map((x) => <li key={x.tag} className="rounded-full bg-card px-3 py-1">{x.title} <span className="text-muted-foreground">{x.n}</span></li>)}</ul>
          <p className="mt-2 text-sm text-muted-foreground">Every wrong or skipped question is now in <Link className="text-brand hover:underline" href="/doubts">Doubts</Link>, so you can practise it again.</p>
        </section>
      )}
      <section>
        <h2 className="mb-2 text-xl font-semibold">Every question</h2>
        <ol className="divide-y overflow-hidden rounded-lg bg-card">
          {qs.map((q, i) => {
            const t = timeById.get(q.id);
            const chosen = ans[q.id]?.option ?? null;
            return (
              <li key={q.id} className="px-5 py-2.5 text-sm">
                <details>
                  <summary className="flex cursor-pointer flex-wrap items-center gap-2">
                    <span className="w-6 font-mono text-muted-foreground">{i + 1}</span>
                    <span className={cn("w-16 text-xs font-medium", t?.correct === null ? "text-muted-foreground" : t?.correct ? "text-ok" : "text-bad")}>{t?.correct === null ? "Skipped" : t?.correct ? "Correct" : "Wrong"}</span>
                    <span className="truncate">{q.nodeTitle} · {q.typeLabel}</span>
                    <span className="ml-auto font-mono text-xs text-muted-foreground">{Math.round((t?.timeMs ?? 0) / 1000)} s</span>
                  </summary>
                  <div className="mt-2 space-y-2">
                    <p className="whitespace-pre-wrap">{q.stem}</p>
                    {q.code && <pre className="max-h-64 overflow-auto rounded border bg-code-bg p-2 font-mono text-xs">{q.code}</pre>}
                    <ul>{q.options.map((o) => <li key={o.id} className={cn("font-mono text-xs", o.id === q.correctOption && "text-ok", o.id === chosen && o.id !== q.correctOption && "text-bad")}>{o.id === q.correctOption ? "✓" : o.id === chosen ? "✗" : "·"} {o.text}{o.id === chosen && o.id !== q.correctOption && q.feedback[o.id]?.whyWrong ? ` — ${q.feedback[o.id].whyWrong}` : ""}</li>)}</ul>
                    <ExplanationText className="text-muted-foreground" text={q.explanation} />
                  </div>
                </details>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}

function Stat({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: string }) {
  return (
    <div>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className={cn("text-2xl font-semibold tabular-nums", tone)}>{value}</p>
      {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
    </div>
  );
}
