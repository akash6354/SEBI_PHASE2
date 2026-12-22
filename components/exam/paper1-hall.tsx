"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { wordCount } from "@/lib/writing/checks";
import { Info } from "lucide-react";
import { ExamButton, ExamHeader, ExamModal, TimeLeft, exitFullscreen, useCountdown, useLeaveGuard } from "./exam-chrome";
import { InstructionsBody, type ExamFacts } from "./instructions";

type Task = { id: string; kind: string; content: Record<string, unknown> };
type Section = { kind: string; title: string; marks: number; suggestedMinutes?: number; wordTarget?: number; wordLimit?: number };

/** Descriptive paper console: section tabs, the prompt on the left, a plain typing area on the right. */
export function Paper1Hall({ id, examName, paperTitle, username, secondsLeft, sections, tasks, facts }: {
  id: string; examName: string; paperTitle: string; username: string; secondsLeft: number; sections: Section[]; tasks: Task[]; facts: ExamFacts;
}) {
  const [tab, setTab] = useState(tasks[0]?.id);
  const [texts, setTexts] = useState<Record<string, string>>({});
  const [modal, setModal] = useState<null | "submit" | "instructions">(null);
  const [phase, setPhase] = useState<"exam" | "submitting" | "done">("exam");
  const [auto, setAuto] = useState(false);
  useLeaveGuard(phase === "exam");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- restores the local draft after hydration (localStorage is not available on the server)
    try { setTexts(JSON.parse(localStorage.getItem(`p1mock:${id}`) ?? "{}")); } catch {}
  }, [id]);
  useEffect(() => { try { localStorage.setItem(`p1mock:${id}`, JSON.stringify(texts)); } catch {} }, [texts, id]);

  const submit = useCallback(async (isAuto: boolean) => {
    setModal(null); setPhase("submitting"); setAuto(isAuto);
    await fetch("/api/mocks/paper1", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "submit", id, texts }) });
    setPhase("done");
    exitFullscreen();
  }, [id, texts]);
  const phaseRef = useRef(phase);
  useEffect(() => { phaseRef.current = phase; }, [phase]);
  const left = useCountdown(secondsLeft, () => { if (phaseRef.current === "exam") void submit(true); });

  const secFor = (t: Task) => sections.find((s) => s.kind === t.kind);
  const rows = tasks.map((t) => ({ title: secFor(t)?.title ?? t.kind, marks: secFor(t)?.marks ?? 0, words: wordCount(texts[t.id] ?? "") }));

  if (phase !== "exam") {
    return (
      <div className="flex min-h-dvh flex-col">
        <ExamHeader examName={examName} paperTitle={paperTitle} username={username} />
        <div className="mx-auto w-full max-w-2xl flex-1 space-y-4 p-6">
          {phase === "submitting" ? <p className="text-center text-lg">Submitting and grading your answers…</p> : (
            <>
              <div className="rounded-lg border bg-card p-5 text-center">
                <p className="text-lg font-semibold">{auto ? "Time is up. Your paper has been submitted." : "Your paper has been submitted."}</p>
              </div>
              <WordTable rows={rows} />
              <div className="flex justify-center">
                <Link href={`/mock/paper1?id=${id}`} replace className="inline-flex h-10 items-center rounded-md bg-primary px-5 font-medium text-primary-foreground hover:brightness-110">View result &amp; feedback</Link>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  const t = tasks.find((x) => x.id === tab) ?? tasks[0];
  if (!t) return <p className="p-6">No tasks available.</p>;
  const c = t.content ?? {};
  const qs = (c.questions as { q: string; marks: number }[] | undefined) ?? [];
  const sec = secFor(t);
  const words = wordCount(texts[t.id] ?? "");
  const passageWords = t.kind === "precis" ? String(c.passage ?? "").split(/\s+/).filter(Boolean).length : 0;
  const idx = tasks.findIndex((x) => x.id === t.id);

  return (
    <div className="flex h-dvh flex-col">
      <ExamHeader examName={examName} paperTitle={paperTitle} username={username} />
      <div className="flex flex-wrap items-end gap-1 border-b bg-card px-3 pt-1.5">
        {tasks.map((x) => {
          const s = secFor(x);
          return (
            <button key={x.id} onClick={() => setTab(x.id)}
              className={cn("rounded-t-md border border-b-0 px-3 py-1 text-sm", x.id === t.id ? "bg-primary font-medium text-primary-foreground" : "bg-muted hover:bg-[var(--ex-bar)]")}>
              {s?.title ?? x.kind} <span className="opacity-75">({s?.marks})</span>
            </button>
          );
        })}
        <div className="mb-1.5 ml-auto flex items-center gap-2">
          <ExamButton onClick={() => setModal("instructions")} aria-label="Instructions"><Info className="size-4" /><span className="hidden sm:inline">Instructions</span></ExamButton>
          <TimeLeft left={left} />
        </div>
      </div>

      <div className="grid min-h-0 flex-1 lg:grid-cols-2">
        <section className="min-h-0 overflow-auto border-b p-4 text-[15px] leading-7 lg:border-r lg:border-b-0" onCopy={(e) => e.preventDefault()}>
          <p className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{sec?.title} · {sec?.marks} marks{sec?.suggestedMinutes ? ` · suggested ${sec.suggestedMinutes} min` : ""}</p>
          {t.kind === "essay" ? (
            <>
              <p className="text-lg font-semibold">{String(c.topic)}</p>
              {sec?.wordTarget && <p className="mt-2 text-sm text-muted-foreground">Write about {sec.wordTarget} words{sec.wordLimit ? ` (limit ${sec.wordLimit})` : ""}.</p>}
            </>
          ) : (
            <>
              {c.title ? <p className="font-semibold">{String(c.title)}</p> : null}
              <p className="whitespace-pre-wrap">{String(c.passage ?? "")}</p>
            </>
          )}
          {t.kind === "precis" && <p className="mt-3 rounded-md bg-[var(--ex-bar)] px-3 py-2 text-sm">Write a précis of about one-third of the passage ({Math.round(passageWords / 3)} words of {passageWords}), with a title on the first line.</p>}
          {qs.length > 0 && <ol className="mt-4 list-decimal space-y-1 pl-5">{qs.map((x) => <li key={x.q}>{x.q} <span className="text-xs text-muted-foreground">({x.marks} marks)</span></li>)}</ol>}
        </section>
        <section className="flex min-h-0 flex-col p-3">
          <textarea
            key={t.id}
            aria-label={`${sec?.title ?? t.kind} answer`}
            value={texts[t.id] ?? ""}
            onChange={(e) => setTexts((x) => ({ ...x, [t.id]: e.target.value }))}
            onPaste={(e) => e.preventDefault()}
            onDrop={(e) => e.preventDefault()}
            spellCheck={false} autoCorrect="off" autoComplete="off" autoCapitalize="off"
            placeholder={t.kind === "comprehension" ? "Q1. …\n\nQ2. …" : t.kind === "precis" ? "Title\n\nYour précis…" : "Type your essay here…"}
            className="min-h-0 w-full flex-1 resize-none rounded-md border bg-card p-4 text-[15px] leading-7 outline-none focus:border-primary"
          />
          <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
            <span>Words: <b className={cn("tabular-nums text-foreground", sec?.wordLimit && words > sec.wordLimit && "text-[var(--st-not)]")}>{words}</b>{sec?.wordLimit ? ` / ${sec.wordLimit}` : ""}</span>
          </div>
        </section>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t bg-card px-3 py-2">
        <ExamButton disabled={idx <= 0} onClick={() => setTab(tasks[idx - 1].id)}>Previous section</ExamButton>
        <ExamButton disabled={idx >= tasks.length - 1} onClick={() => setTab(tasks[idx + 1].id)}>Next section</ExamButton>
        <ExamButton tone="submit" className="ml-auto" onClick={() => setModal("submit")}>Submit</ExamButton>
      </div>

      {modal === "submit" && (
        <ExamModal title="Submit paper" onClose={() => setModal(null)}>
          <WordTable rows={rows} />
          <p className="mt-4 text-sm">Are you sure you want to submit all sections? You will not be able to edit your answers.</p>
          <div className="mt-4 flex justify-end gap-2">
            <ExamButton onClick={() => setModal(null)}>No, go back</ExamButton>
            <ExamButton tone="submit" onClick={() => void submit(false)}>Yes, submit</ExamButton>
          </div>
        </ExamModal>
      )}
      {modal === "instructions" && <ExamModal title="Instructions" wide onClose={() => setModal(null)}><InstructionsBody facts={facts} /></ExamModal>}
    </div>
  );
}

function WordTable({ rows }: { rows: { title: string; marks: number; words: number }[] }) {
  return (
    <div className="overflow-x-auto rounded-md border">
      <table className="w-full text-sm">
        <thead className="bg-[var(--ex-bar)]"><tr><th className="px-3 py-2 text-left">Section</th><th className="px-3 py-2 text-center">Marks</th><th className="px-3 py-2 text-center">Words written</th><th className="px-3 py-2 text-center">Status</th></tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.title} className="border-t"><td className="px-3 py-2 font-medium">{r.title}</td><td className="px-3 py-2 text-center">{r.marks}</td><td className="px-3 py-2 text-center tabular-nums">{r.words}</td><td className="px-3 py-2 text-center">{r.words > 0 ? "Attempted" : "Not attempted"}</td></tr>
        ))}</tbody>
      </table>
    </div>
  );
}
