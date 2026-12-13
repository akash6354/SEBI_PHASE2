"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ServedQuestion } from "@/lib/learner/session";
import type { MockAnswer } from "@/lib/mocks/paper2";

const LANG: Record<string, string> = { c: "C", cpp: "C++", java: "Java", python: "Python" };

/** Exam UI: palette, mark-for-review, clear, countdown with auto-submit, no feedback until submit. */
export function MockExam({ id, title, questions, answers: initial, secondsLeft, marks, negative }: {
  id: string; title: string; questions: ServedQuestion[]; answers: Record<string, MockAnswer>; secondsLeft: number; marks: number; negative: number;
}) {
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<string, MockAnswer>>(initial);
  const [i, setI] = useState(0);
  const [left, setLeft] = useState(secondsLeft);
  const [visited, setVisited] = useState<Set<string>>(() => new Set(Object.keys(initial)));
  const [submitting, setSubmitting] = useState(false);
  const enteredAt = useRef(Date.now());
  const q = questions[i];

  const addTime = useCallback((qid: string) => {
    const dt = Date.now() - enteredAt.current;
    enteredAt.current = Date.now();
    setAnswers((a) => ({ ...a, [qid]: { option: a[qid]?.option ?? null, marked: a[qid]?.marked ?? false, timeMs: (a[qid]?.timeMs ?? 0) + dt, confidence: a[qid]?.confidence ?? null } }));
  }, []);
  const go = (j: number) => { if (q) addTime(q.id); setI(j); setVisited((v) => new Set(v).add(questions[j].id)); };

  const submit = useCallback(async (auto = false) => {
    if (!auto && !confirm("Submit the mock? You cannot change answers afterwards.")) return;
    setSubmitting(true);
    const final = { ...answers };
    if (q) final[q.id] = { ...(final[q.id] ?? { option: null, marked: false, timeMs: 0 }), timeMs: (final[q.id]?.timeMs ?? 0) + (Date.now() - enteredAt.current) };
    await fetch(`/api/mocks/${id}/submit`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(final) });
    router.refresh();
  }, [answers, q, id, router]);

  useEffect(() => { setVisited((v) => new Set(v).add(questions[0]?.id)); }, [questions]);
  useEffect(() => {
    const t = setInterval(() => setLeft((x) => x - 1), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => { if (left <= 0 && !submitting) void submit(true); }, [left, submitting, submit]);
  // Autosave answers to the server every 15 s.
  useEffect(() => {
    const t = setInterval(() => { void fetch(`/api/mocks/${id}/answers`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(answers) }).catch(() => {}); }, 15000);
    return () => clearInterval(t);
  }, [answers, id]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!q || e.metaKey || e.ctrlKey) return;
      const n = Number(e.key);
      if (n >= 1 && n <= q.options.length) setAnswers((a) => ({ ...a, [q.id]: { ...(a[q.id] ?? { marked: false, timeMs: 0 }), option: q.options[n - 1].id } }));
      if (e.key.toLowerCase() === "n" && i < questions.length - 1) go(i + 1);
      if (e.key.toLowerCase() === "p" && i > 0) go(i - 1);
      if (e.key.toLowerCase() === "m") setAnswers((a) => ({ ...a, [q.id]: { option: a[q.id]?.option ?? null, timeMs: a[q.id]?.timeMs ?? 0, marked: !a[q.id]?.marked } }));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!q) return <p>No questions available.</p>;
  const a = answers[q.id];
  const answeredN = Object.values(answers).filter((x) => x.option).length;
  const status = (qq: ServedQuestion) => {
    const x = answers[qq.id];
    if (x?.marked && x.option) return "bg-info text-white";
    if (x?.marked) return "bg-warn text-black";
    if (x?.option) return "bg-ok text-white";
    if (visited.has(qq.id)) return "bg-bad/70 text-white";
    return "bg-muted";
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_17rem]">
      <div className="space-y-3">
        <div className="flex items-center gap-3 rounded-xl border px-3 py-2 text-sm">
          <span className="font-semibold">{title}</span>
          <span className="text-muted-foreground">Q {i + 1}/{questions.length} · +{marks}/−{negative}</span>
          <span className={cn("ml-auto font-mono text-base", left < 300 && "text-bad")}>{Math.floor(Math.max(0, left) / 3600)}:{String(Math.floor((Math.max(0, left) % 3600) / 60)).padStart(2, "0")}:{String(Math.max(0, left) % 60).padStart(2, "0")}</span>
        </div>
        <div className="rounded-xl border p-4">
          <div className="mb-2 flex gap-1.5 text-xs">
            <span className="rounded-full bg-muted px-2">{q.typeLabel}</span>
            {q.language && <span className="rounded-full bg-primary/15 px-2 text-primary">{LANG[q.language] ?? q.language}</span>}
          </div>
          <p className="whitespace-pre-wrap">{q.stem}</p>
          {q.codeHtml && (
            <pre className="code-lines mt-3 overflow-x-auto rounded-lg border bg-code-bg py-2 font-mono text-[13px] leading-6">
              {q.codeHtml.map((h, k) => <div key={k} className="flex px-3"><span className="mr-3 w-6 shrink-0 select-none text-right text-muted-foreground/60">{k + 1}</span><span dangerouslySetInnerHTML={{ __html: h || " " }} /></div>)}
            </pre>
          )}
          <div className="mt-3 grid gap-2">
            {q.options.map((o, k) => (
              <button key={o.id} onClick={() => setAnswers((x) => ({ ...x, [q.id]: { ...(x[q.id] ?? { marked: false, timeMs: 0 }), option: o.id } }))}
                className={cn("flex gap-3 rounded-lg border px-3 py-2 text-left", a?.option === o.id ? "border-primary bg-primary/10" : "hover:bg-muted")}>
                <kbd className="rounded border bg-muted px-1.5 font-mono text-xs">{k + 1}</kbd><span className="whitespace-pre-wrap font-mono text-sm">{o.text}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" disabled={i === 0} onClick={() => go(i - 1)}>Previous</Button>
          <Button variant="outline" onClick={() => setAnswers((x) => ({ ...x, [q.id]: { option: x[q.id]?.option ?? null, timeMs: x[q.id]?.timeMs ?? 0, marked: !x[q.id]?.marked } }))}>{a?.marked ? "Unmark" : "Mark for review"}</Button>
          <Button variant="ghost" onClick={() => setAnswers((x) => ({ ...x, [q.id]: { ...(x[q.id] ?? { marked: false, timeMs: 0 }), option: null } }))}>Clear response</Button>
          <Button className="ml-auto" disabled={i >= questions.length - 1} onClick={() => go(i + 1)}>Save & next</Button>
        </div>
      </div>
      <aside className="space-y-3">
        <div className="rounded-xl border p-3">
          <p className="mb-2 text-sm font-semibold">Question palette</p>
          <div className="grid grid-cols-8 gap-1">
            {questions.map((qq, k) => <button key={qq.id} onClick={() => go(k)} aria-label={`Question ${k + 1}`} className={cn("h-7 rounded text-xs font-mono", status(qq), k === i && "ring-2 ring-primary ring-offset-1 ring-offset-background")}>{k + 1}</button>)}
          </div>
          <ul className="mt-3 space-y-1 text-xs">
            <li><span className="mr-1 inline-block size-3 rounded bg-ok" />answered</li>
            <li><span className="mr-1 inline-block size-3 rounded bg-bad/70" />visited, not answered</li>
            <li><span className="mr-1 inline-block size-3 rounded bg-warn" />marked for review</li>
            <li><span className="mr-1 inline-block size-3 rounded bg-info" />answered + marked</li>
            <li><span className="mr-1 inline-block size-3 rounded bg-muted" />not visited</li>
          </ul>
          <p className="mt-2 text-xs text-muted-foreground">{answeredN} answered · keys 1–4, N/P, M</p>
        </div>
        <Button className="w-full" variant="destructive" disabled={submitting} onClick={() => submit(false)}>{submitting ? "Submitting…" : "Submit mock"}</Button>
      </aside>
    </div>
  );
}
