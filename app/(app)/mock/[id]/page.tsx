import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/identity";
import { getMock, mockQuestions, type MockAnswer, type MockScore } from "@/lib/mocks/paper2";
import { MockExam } from "./mock-exam";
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
  if (!m.submittedAt) {
    const qs = await mockQuestions(id, m.questionIds, false);
    const elapsed = (Date.now() - m.startedAt.getTime()) / 1000;
    return <MockExam id={id} title={snap.kind === "weekly" ? "Weekly test" : "Paper 2 mock"} questions={qs} answers={m.answers as Record<string, MockAnswer>} secondsLeft={Math.max(0, Math.round(snap.durationMinutes * 60 - elapsed))} marks={snap.marksPerQuestion} negative={snap.negativeMarking} />;
  }
  const s = m.score as MockScore;
  const a = m.analysis as Analysis;
  const qs = await mockQuestions(id, m.questionIds, true);
  const ans = m.answers as Record<string, MockAnswer>;
  const timeById = new Map(a.times.map((t) => [t.id, t]));
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <Link href="/mock" className="text-sm text-muted-foreground hover:underline">← Mocks</Link>
      <h1 className="text-2xl font-semibold">{snap.kind === "weekly" ? "Weekly test" : "Paper 2 mock"} — analysis</h1>
      {snap.questions < snap.requested && <p className="rounded-lg bg-warn/10 p-2 text-sm text-warn">Only {snap.questions} verified questions were available for this mock (the configured format asks for {snap.requested}). The bank grows as content is added.</p>}
      <div className="grid gap-3 sm:grid-cols-4">
        <Stat label="Score" value={`${s.marks.toFixed(2)} / ${s.maxMarks}`} sub={`${s.percent.toFixed(1)}%`} />
        <Stat label="Cutoff" value={`${s.cutoffPercent}%`} sub={s.passedCutoff ? "cleared" : "not cleared"} bad={!s.passedCutoff} />
        <Stat label="Correct / wrong / skipped" value={`${s.correct} / ${s.wrong} / ${s.skipped}`} sub={`−${s.negative.toFixed(2)} negative marks`} />
        <Stat label="Avg time" value={`${Math.round(a.avgTimeMs / 1000)} s`} sub="per question" />
      </div>
      {a.recommended.length > 0 && (
        <div className="rounded-xl border p-4">
          <p className="mb-2 font-semibold">Recommended topics</p>
          <ul className="space-y-1 text-sm">{a.recommended.map((r) => <li key={r.node}><Link className="hover:underline" href={`/topic/${r.node}`}>{r.title}</Link> <span className="text-muted-foreground">{Math.round(r.accuracy * 100)}% of {r.n}</span></li>)}</ul>
        </div>
      )}
      {a.misconceptions.length > 0 && (
        <div className="rounded-xl border p-4">
          <p className="mb-2 font-semibold">Mistakes by misconception</p>
          <ul className="flex flex-wrap gap-2 text-sm">{a.misconceptions.map((x) => <li key={x.tag} className="rounded-full border px-2 py-0.5">{x.title} <b>{x.n}</b></li>)}</ul>
          <p className="mt-2 text-xs text-muted-foreground">Every wrong or skipped answer has been added to <Link className="underline" href="/doubts">Doubts</Link>.</p>
        </div>
      )}
      <div className="rounded-xl border">
        <p className="px-4 py-2 font-semibold">Question by question</p>
        <ol className="divide-y">
          {qs.map((q, i) => {
            const t = timeById.get(q.id);
            const chosen = ans[q.id]?.option ?? null;
            return (
              <li key={q.id} className="px-4 py-2 text-sm">
                <details>
                  <summary className="flex cursor-pointer flex-wrap items-center gap-2">
                    <span className="w-6 font-mono text-muted-foreground">{i + 1}</span>
                    <span className={cn("rounded-full px-2 text-xs", t?.correct === null ? "bg-muted" : t?.correct ? "bg-ok/15 text-ok" : "bg-bad/15 text-bad")}>{t?.correct === null ? "skipped" : t?.correct ? "correct" : "wrong"}</span>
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
      </div>
    </div>
  );
}

function Stat({ label, value, sub, bad }: { label: string; value: string; sub?: string; bad?: boolean }) {
  return (
    <div className="rounded-xl border p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-xl font-semibold">{value}</p>
      {sub && <p className={cn("text-xs", bad ? "text-bad" : "text-muted-foreground")}>{sub}</p>}
    </div>
  );
}
