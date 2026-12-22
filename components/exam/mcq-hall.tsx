"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import type { ServedQuestion } from "@/lib/learner/session";
import type { MockAnswer } from "@/lib/mocks/paper2";
import { ChevronLeft, ChevronRight, FileText, Info, LayoutGrid } from "lucide-react";
import {
  ExamButton, ExamHeader, ExamModal, Legend, StatusMark, TimeLeft, exitFullscreen, useCountdown, useLeaveGuard, type Status,
} from "./exam-chrome";
import { InstructionsBody, type ExamFacts } from "./instructions";

const LANG: Record<string, string> = { c: "C", cpp: "C++", java: "Java", python: "Python" };

/**
 * Exam console for MCQ mocks, laid out like the online exam: no app navigation, a countdown,
 * one question at a time, and a palette. As in the exam, a choice counts only after
 * Save & Next or Mark for Review & Next; jumping away with the palette discards it.
 */
export function McqHall({ id, examName, paperTitle, section, username, questions, answers: initial, secondsLeft, marks, negative, facts }: {
  id: string; examName: string; paperTitle: string; section: string; username: string;
  questions: ServedQuestion[]; answers: Record<string, MockAnswer>; secondsLeft: number; marks: number; negative: number; facts: ExamFacts;
}) {
  const [saved, setSaved] = useState<Record<string, MockAnswer>>(initial);
  const [i, setI] = useState(0);
  const [pending, setPending] = useState<string | null>(initial[questions[0]?.id]?.option ?? null);
  const [visited, setVisited] = useState<Set<string>>(() => new Set([...Object.keys(initial), questions[0]?.id].filter(Boolean)));
  const [panel, setPanel] = useState(true);
  const [mobilePanel, setMobilePanel] = useState(false);
  const [modal, setModal] = useState<null | "submit" | "paper" | "instructions">(null);
  const [phase, setPhase] = useState<"exam" | "submitting" | "done">("exam");
  const [auto, setAuto] = useState(false);
  const enteredAt = useRef(0);
  useEffect(() => { enteredAt.current = Date.now(); }, []);
  const savedRef = useRef(saved);
  useEffect(() => { savedRef.current = saved; }, [saved]);
  const q = questions[i];
  useLeaveGuard(phase === "exam");

  /** Adds the time spent on the current question and applies a change to its saved answer. */
  const commit = useCallback((qid: string, change: Partial<MockAnswer>) => {
    const dt = Date.now() - enteredAt.current;
    enteredAt.current = Date.now();
    setSaved((s) => {
      const prev = s[qid] ?? { option: null, marked: false, timeMs: 0, confidence: null };
      return { ...s, [qid]: { ...prev, ...change, timeMs: prev.timeMs + dt } };
    });
  }, []);

  const goTo = useCallback((j: number) => {
    if (j < 0 || j >= questions.length) return;
    if (q) commit(q.id, {});           // time only: an unsaved choice is discarded
    setI(j);
    setPending(savedRef.current[questions[j].id]?.option ?? null);
    setVisited((v) => new Set(v).add(questions[j].id));
    setMobilePanel(false);
  }, [q, questions, commit]);

  const saveNext = () => { if (!q) return; commit(q.id, { option: pending, marked: false }); next(); };
  const markNext = () => { if (!q) return; commit(q.id, { option: pending, marked: true }); next(); };
  const clear = () => { if (!q) return; setPending(null); commit(q.id, { option: null }); };
  const next = () => {
    const j = Math.min(i + 1, questions.length - 1);
    if (j === i) return;
    setI(j);
    setPending(savedRef.current[questions[j].id]?.option ?? null);
    setVisited((v) => new Set(v).add(questions[j].id));
  };

  const submit = useCallback(async (isAuto: boolean) => {
    setModal(null);
    setPhase("submitting");
    setAuto(isAuto);
    const final = { ...savedRef.current };
    if (q) {
      const prev = final[q.id] ?? { option: null, marked: false, timeMs: 0 };
      final[q.id] = { ...prev, timeMs: prev.timeMs + (Date.now() - enteredAt.current) };
    }
    await fetch(`/api/mocks/${id}/submit`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(final) });
    setSaved(final);
    setPhase("done");
    exitFullscreen();
  }, [id, q]);

  const phaseRef = useRef(phase);
  useEffect(() => { phaseRef.current = phase; }, [phase]);
  const left = useCountdown(secondsLeft, () => { if (phaseRef.current === "exam") void submit(true); });
  // Autosave saved answers every 15 s (the exam console keeps responses on the server too).
  useEffect(() => {
    if (phase !== "exam") return;
    const t = setInterval(() => { void fetch(`/api/mocks/${id}/answers`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(savedRef.current) }).catch(() => {}); }, 15000);
    return () => clearInterval(t);
  }, [id, phase]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!q || modal || phase !== "exam" || e.metaKey || e.ctrlKey || e.altKey) return;
      if ((e.target as HTMLElement)?.tagName === "SELECT") return;
      const n = Number(e.key);
      if (n >= 1 && n <= q.options.length) { setPending(q.options[n - 1].id); e.preventDefault(); }
      else if (e.key === "Enter") { e.preventDefault(); saveNext(); }
      else if (e.key.toLowerCase() === "m") markNext();
      else if (e.key.toLowerCase() === "c") clear();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const statusOf = useCallback((qq: ServedQuestion): Status => {
    const a = saved[qq.id];
    if (a?.marked && a.option) return "ansmark";
    if (a?.marked) return "mark";
    if (a?.option) return "ans";
    return visited.has(qq.id) ? "not" : "none";
  }, [saved, visited]);
  const counts = useMemo(() => {
    const c: Record<Status, number> = { none: 0, not: 0, ans: 0, mark: 0, ansmark: 0 };
    for (const qq of questions) c[statusOf(qq)]++;
    return c;
  }, [questions, statusOf]);

  if (!q) return <p className="p-6">No questions available.</p>;

  if (phase !== "exam") {
    return (
      <div className="flex min-h-dvh flex-col">
        <ExamHeader examName={examName} paperTitle={paperTitle} username={username} />
        <div className="mx-auto w-full max-w-2xl flex-1 space-y-4 p-6">
          {phase === "submitting" ? <p className="text-center text-lg">Submitting your responses…</p> : (
            <>
              <div className="rounded-lg border bg-card p-5 text-center">
                <p className="text-lg font-semibold">{auto ? "Time is up. Your test has been submitted." : "Your test has been submitted."}</p>
                <p className="mt-1 text-sm text-muted-foreground">Thank you. Here is the record of your responses.</p>
              </div>
              <SummaryTable section={section} total={questions.length} counts={counts} />
              <div className="flex justify-center">
                <Link href={`/mock/${id}`} replace className="inline-flex h-10 items-center rounded-md bg-primary px-5 font-medium text-primary-foreground hover:brightness-110">View result &amp; analysis</Link>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  const a = saved[q.id];
  const palette = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b p-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-md bg-muted text-muted-foreground" aria-hidden>
          <svg viewBox="0 0 24 24" className="size-8" fill="currentColor"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7z" /></svg>
        </span>
        <div className="min-w-0 text-sm"><p className="text-xs text-muted-foreground">Candidate</p><p className="truncate font-mono font-semibold">{username}</p></div>
      </div>
      <div className="border-b p-3"><Legend counts={counts} /></div>
      <div className="bg-[var(--ex-bar)] px-3 py-1.5 text-sm font-semibold">{section}</div>
      <p className="px-3 pt-2 text-xs text-muted-foreground">Choose a question</p>
      <div className="min-h-0 flex-1 overflow-auto p-3">
        <div className="grid grid-cols-5 gap-2">
          {questions.map((qq, k) => (
            <button key={qq.id} onClick={() => goTo(k)} aria-label={`Question ${k + 1}`} aria-current={k === i ? "true" : undefined}
              className="rounded-md">
              {/* Current question: a thin ring that follows the tile's own shape. */}
              <StatusMark status={statusOf(qq)} className={cn("h-9 w-full text-sm", k === i && "ring-2 ring-[var(--ex-head)] ring-offset-2 ring-offset-[var(--card)]")}>{k + 1}</StatusMark>
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 border-t p-3">
        <ExamButton className="whitespace-nowrap px-2" onClick={() => setModal("paper")}><FileText className="size-4" />Question Paper</ExamButton>
        <ExamButton className="whitespace-nowrap px-2" onClick={() => setModal("instructions")}><Info className="size-4" />Instructions</ExamButton>
        <ExamButton tone="submit" className="col-span-2" onClick={() => setModal("submit")}>Submit</ExamButton>
      </div>
    </div>
  );

  return (
    <div className="flex h-dvh flex-col">
      <ExamHeader examName={examName} paperTitle={paperTitle} username={username} />
      <div className="flex flex-wrap items-center gap-2 border-b bg-card px-3 py-1.5">
        <span className="rounded-t-md border border-b-0 bg-primary px-3 py-1 text-sm font-medium text-primary-foreground">{section}</span>
        <span className="hidden text-xs text-muted-foreground sm:inline">Questions: {questions.length}</span>
        <div className="ml-auto flex items-center gap-2">
          <TimeLeft left={left} />
          <ExamButton className="md:hidden" onClick={() => setMobilePanel(true)} aria-label="Question palette"><LayoutGrid className="size-4" /></ExamButton>
        </div>
      </div>

      <div className="flex min-h-0 flex-1">
        <main className="flex min-w-0 flex-1 flex-col">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b bg-[var(--ex-bar)] px-4 py-2 text-sm">
            <span className="font-semibold">Question No. {i + 1}</span>
            {q.language && <span className="rounded border bg-card px-1.5 text-xs">Language: {LANG[q.language] ?? q.language}</span>}
            <span className="ml-auto text-xs text-muted-foreground">Marks: <b className="text-[var(--st-ans)]">+{marks}</b> · Negative: <b className="text-[var(--st-not)]">−{negative}</b></span>
            <label className="flex items-center gap-1 text-xs text-muted-foreground">View in
              <select className="rounded border bg-card px-1 py-0.5 text-foreground" defaultValue="en" aria-label="Question language"><option value="en">English</option></select>
            </label>
          </div>
          <div className="min-h-0 flex-1 overflow-auto px-4 py-4 sm:px-6">
            <p className="whitespace-pre-wrap text-[15px] leading-7">{q.stem}</p>
            {q.codeHtml && (
              <pre className="code-lines mt-4 overflow-x-auto rounded-md border bg-code-bg py-2 font-mono text-[13px] leading-6">
                {q.codeHtml.map((h, k) => <div key={k} className="flex px-3"><span className="mr-3 w-6 shrink-0 select-none text-right text-muted-foreground/60">{k + 1}</span><span dangerouslySetInnerHTML={{ __html: h || " " }} /></div>)}
              </pre>
            )}
            <fieldset className="mt-5 space-y-2" aria-label={`Options for question ${i + 1}`}>
              {q.options.map((o) => (
                <label key={o.id} className={cn("flex cursor-pointer items-start gap-3 rounded-md border bg-card px-3 py-2.5", pending === o.id ? "bg-primary/[0.06]" : "hover:bg-muted")}>
                  <input type="radio" name={`q-${q.id}`} className="mt-1 size-4 accent-[var(--primary)]" checked={pending === o.id} onChange={() => setPending(o.id)} />
                  <span className="whitespace-pre-wrap font-mono text-sm leading-6">{o.text}</span>
                </label>
              ))}
            </fieldset>
            {pending !== (a?.option ?? null) && <p className="mt-3 text-xs text-muted-foreground">Not saved yet: press Save &amp; Next or Mark for Review &amp; Next.</p>}
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t bg-card px-3 py-2">
            <ExamButton onClick={markNext}>Mark for Review &amp; Next</ExamButton>
            <ExamButton onClick={clear}>Clear Response</ExamButton>
            <div className="ml-auto flex gap-2">
              <ExamButton onClick={() => goTo(i - 1)} disabled={i === 0} aria-label="Previous question"><ChevronLeft className="size-4" />Back</ExamButton>
              <ExamButton tone="primary" onClick={saveNext}>Save &amp; Next</ExamButton>
            </div>
          </div>
        </main>

        <div className="relative hidden md:flex">
          <button onClick={() => setPanel((p) => !p)} aria-label={panel ? "Hide palette" : "Show palette"}
            className="absolute top-1/2 -left-4 z-10 grid h-12 w-4 -translate-y-1/2 place-items-center rounded-l-md bg-[var(--ex-head)] text-[var(--ex-head-fg)]">
            {panel ? <ChevronRight className="size-3" /> : <ChevronLeft className="size-3" />}
          </button>
          {panel && <aside className="w-80 border-l bg-card">{palette}</aside>}
        </div>
      </div>

      {mobilePanel && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <button className="flex-1 bg-black/40" aria-label="Close palette" onClick={() => setMobilePanel(false)} />
          <aside className="w-[85vw] max-w-80 bg-card">{palette}</aside>
        </div>
      )}

      {modal === "submit" && (
        <ExamModal title="Submit test" wide onClose={() => setModal(null)}>
          <SummaryTable section={section} total={questions.length} counts={counts} />
          {pending !== (a?.option ?? null) && <p className="mt-3 text-sm text-[var(--st-not)]">Your current choice on question {i + 1} is not saved and will not count.</p>}
          <p className="mt-4 text-sm">Are you sure you want to submit? You will not be able to change your answers.</p>
          <div className="mt-4 flex justify-end gap-2">
            <ExamButton onClick={() => setModal(null)}>No, go back</ExamButton>
            <ExamButton tone="submit" onClick={() => void submit(false)}>Yes, submit</ExamButton>
          </div>
        </ExamModal>
      )}
      {modal === "paper" && (
        <ExamModal title="Question Paper" wide onClose={() => setModal(null)}>
          <ol className="space-y-4">
            {questions.map((qq, k) => (
              <li key={qq.id} className="border-b pb-3 text-sm last:border-0">
                <button className="font-semibold text-primary hover:underline" onClick={() => { setModal(null); goTo(k); }}>Question {k + 1}</button>
                <p className="mt-1 line-clamp-3 whitespace-pre-wrap">{qq.stem}</p>
              </li>
            ))}
          </ol>
        </ExamModal>
      )}
      {modal === "instructions" && (
        <ExamModal title="Instructions" wide onClose={() => setModal(null)}>
          <InstructionsBody facts={facts} />
        </ExamModal>
      )}
    </div>
  );
}

function SummaryTable({ section, total, counts }: { section: string; total: number; counts: Record<Status, number> }) {
  const cols: [string, number][] = [["No. of Questions", total], ["Answered", counts.ans], ["Not Answered", counts.not], ["Marked for Review", counts.mark], ["Answered & Marked for Review", counts.ansmark], ["Not Visited", counts.none]];
  return (
    <div className="overflow-x-auto rounded-md border">
      <table className="w-full text-sm">
        <thead className="bg-[var(--ex-bar)]">
          <tr><th className="px-3 py-2 text-left">Section</th>{cols.map(([h]) => <th key={h} className="px-3 py-2 text-center font-medium">{h}</th>)}</tr>
        </thead>
        <tbody>
          <tr className="border-t"><td className="px-3 py-2 font-medium">{section}</td>{cols.map(([h, v]) => <td key={h} className="px-3 py-2 text-center tabular-nums">{v}</td>)}</tr>
        </tbody>
      </table>
    </div>
  );
}
