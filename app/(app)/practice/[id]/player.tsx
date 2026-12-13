"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { enqueue, newClientId } from "@/lib/offline/queue";
import type { ServedQuestion } from "@/lib/learner/session";
import { CheckCircle2, XCircle, HelpCircle, Flag, StickyNote, Keyboard, ArrowRight, Timer, Bot, Play, ListOrdered } from "lucide-react";
import { TracePanel } from "./trace-panel";
import { RunPanel } from "./run-panel";
import { ExplanationText } from "@/components/explanation-text";

type SessionInfo = { title: string; mode: string; nodeId: string | null; answered: number; correct: number; target: number; finished: boolean; outcome: { score: number; passed?: boolean; message: string; changes: { nodeId: string; from: string; to: string }[] } | null; targetSecondsPerQuestion: number | null };
type Confidence = "sure" | "fifty" | "guess" | null;
type Answered = { chosen: string | null; skipped: boolean; correct: boolean; clientId: string; doubtId?: number | null; synced: boolean; changes?: { nodeId: string; from: string; to: string }[] };

const LANG_LABEL: Record<string, string> = { c: "C", cpp: "C++", java: "Java", python: "Python" };
const DIFF_LABEL: Record<string, string> = { easy: "Easy", medium: "Medium", hard: "Hard", exam_plus: "Exam+" };

export function Player({ sessionId, back, aiEnabled }: { sessionId: string; back: string; aiEnabled: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState<ServedQuestion | null>(null);
  const [info, setInfo] = useState<SessionInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confidence, setConfidence] = useState<Confidence>(null);
  const [answered, setAnswered] = useState<Answered | null>(null);
  const [showExplain, setShowExplain] = useState(true);
  const [panel, setPanel] = useState<null | "trace" | "run" | "note" | "report" | "help">(null);
  const [elapsed, setElapsed] = useState(0);
  const startRef = useRef(Date.now());
  const pendingSubmit = useRef<Promise<unknown> | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (pendingSubmit.current) await pendingSubmit.current.catch(() => {});
      const r = await fetch(`/api/sessions/${sessionId}/next`, { cache: "no-store" });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const j = (await r.json()) as { question: ServedQuestion | null; session: SessionInfo };
      setQ(j.question);
      setInfo(j.session);
      setAnswered(null);
      setConfidence(null);
      setPanel(null);
      setShowExplain(true);
      startRef.current = Date.now();
      setElapsed(0);
    } catch (e) {
      setError(navigator.onLine ? `Could not load the next question (${e instanceof Error ? e.message : e}).` : "You are offline. Downloaded packs work offline; this session needs the server.");
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    if (answered || !q) return;
    const t = setInterval(() => setElapsed(Math.round((Date.now() - startRef.current) / 1000)), 1000);
    return () => clearInterval(t);
  }, [answered, q]);

  const submit = useCallback((optionId: string | null) => {
    if (!q || answered) return;
    const skipped = optionId === null;
    const correct = !skipped && optionId === q.correctOption;
    const clientId = newClientId();
    const payload = {
      clientId, questionId: q.id, chosenOption: optionId, skipped, notSure: false, confidence,
      timeMs: Date.now() - startRef.current, mode: info?.mode ?? "custom", sessionId, createdAt: Date.now(),
    };
    setAnswered({ chosen: optionId, skipped, correct, clientId, synced: false });
    // Grade instantly on the client, record on the server (or queue offline: the server re-grades on sync).
    pendingSubmit.current = fetch("/api/attempts", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) })
      .then(async (r) => {
        if (!r.ok) throw new Error(String(r.status));
        const j = await r.json();
        setAnswered((a) => (a && a.clientId === clientId ? { ...a, synced: true, doubtId: j.result.doubtId, changes: j.result.changes } : a));
        if (j.session) setInfo((s) => (s ? { ...s, answered: j.session.answered, finished: j.session.finished, outcome: j.session.outcome, correct: s.correct + (correct ? 1 : 0) } : s));
      })
      .catch(async () => {
        await enqueue("attempt", payload, clientId);
      });
  }, [q, answered, confidence, info, sessionId]);

  const markNotSure = async () => {
    if (!q || !answered) return;
    if (pendingSubmit.current) await pendingSubmit.current.catch(() => {});
    const r = await fetch("/api/doubts", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ questionId: q.id, attemptClientId: answered.clientId }) });
    const j = await r.json().catch(() => ({}));
    setAnswered((a) => (a ? { ...a, doubtId: j.doubtId ?? a.doubtId } : a));
  };

  // Keyboard: 1–4 answer, 0 = I don't know, S/F/G confidence, N next, E explanation, T trace, ? help.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (!answered && q) {
        const n = Number(k);
        if (k >= "1" && k <= "9" && q.options[n - 1]) { e.preventDefault(); submit(q.options[n - 1].id); return; }
        if (k === "0") { e.preventDefault(); submit(null); return; }
        if (k === "s") setConfidence((c) => (c === "sure" ? null : "sure"));
        if (k === "f") setConfidence((c) => (c === "fifty" ? null : "fifty"));
        if (k === "g") setConfidence((c) => (c === "guess" ? null : "guess"));
      }
      if (answered && (k === "n" || k === "enter")) { e.preventDefault(); void load(); }
      if (k === "e") setShowExplain((x) => !x);
      if (k === "t" && q?.code) setPanel((p) => (p === "trace" ? null : "trace"));
      if (k === "?") setPanel((p) => (p === "help" ? null : "help"));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [answered, q, submit, load]);

  if (error) return <div className="space-y-3"><p className="text-bad">{error}</p><Button onClick={load}>Retry</Button></div>;
  if (loading && !q) return <div className="h-64 animate-pulse rounded-xl bg-muted" />;

  if (!q) {
    const o = info?.outcome;
    return (
      <div className="mx-auto max-w-xl space-y-4 py-6 text-center">
        <h1 className="text-2xl font-semibold">{info?.title ?? "Session"} — done</h1>
        {o ? <p>{o.message}</p> : <p className="text-muted-foreground">No more fresh questions for this set right now.</p>}
        {o?.changes?.map((c) => <p key={c.nodeId} className="text-sm">Topic state: {c.from} → <b>{c.to}</b></p>)}
        <div className="flex justify-center gap-2">
          <Button onClick={() => router.push(back)}>Back</Button>
          <Button variant="outline" onClick={() => router.push("/doubts")}>Open Doubts</Button>
        </div>
      </div>
    );
  }

  const fb = answered ? q.feedback : null;
  const pace = info?.targetSecondsPerQuestion;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <Link href={back} className="hover:underline">← {info?.title ?? "Back"}</Link>
        <span className="ml-auto flex items-center gap-1">
          <Timer className="size-3.5" />
          <span className={cn("font-mono", pace && elapsed > pace && "text-bad")}>{Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, "0")}</span>
          {pace ? <span>/ {pace}s target</span> : null}
        </span>
        <span>· {info?.target ? `${Math.min(q.index, info.target)}/${info.target}` : `#${q.index}`}</span>
        {info && info.answered > 0 && <span>· {info.correct}/{info.answered} correct</span>}
      </div>

      <div className="rounded-xl border bg-card p-4 md:p-5">
        <div className="mb-2 flex flex-wrap items-center gap-1.5 text-xs">
          <span className="rounded-full bg-muted px-2 py-0.5">{q.typeLabel}</span>
          <span className="rounded-full bg-muted px-2 py-0.5">{DIFF_LABEL[q.difficulty] ?? q.difficulty}</span>
          {q.language && <span className="rounded-full bg-primary/15 px-2 py-0.5 text-primary">{LANG_LABEL[q.language] ?? q.language}</span>}
          <span className="text-muted-foreground">{q.nodeTitle}</span>
        </div>
        {q.reason && <p className="mb-2 rounded bg-info/10 px-2 py-1 text-xs text-info">{q.reason}</p>}
        <p className="whitespace-pre-wrap text-[15px] leading-relaxed">{q.stem}</p>

        {q.codeHtml && (
          <pre className="code-lines mt-3 overflow-x-auto rounded-lg border bg-code-bg py-2 font-mono text-[13px] leading-6">
            {q.codeHtml.map((html, i) => {
              const tag = q.lineTags[String(i + 1)];
              return (
                <div key={i} className="flex px-3" title={answered && tag ? tag : undefined}>
                  <span className="mr-3 w-6 shrink-0 select-none text-right text-muted-foreground/60">{i + 1}</span>
                  <span dangerouslySetInnerHTML={{ __html: html || " " }} />
                </div>
              );
            })}
          </pre>
        )}
        {q.environment && <p className="mt-1 text-[11px] text-muted-foreground">{q.environment}</p>}

        <div className="mt-4 grid gap-2" role="radiogroup" aria-label="Options">
          {q.options.map((o, i) => {
            const isChosen = answered?.chosen === o.id;
            const isCorrect = o.id === q.correctOption;
            return (
              <button
                key={o.id}
                role="radio"
                aria-checked={isChosen}
                disabled={!!answered}
                onClick={() => submit(o.id)}
                className={cn(
                  "flex items-start gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors",
                  !answered && "hover:border-primary hover:bg-primary/5",
                  answered && isCorrect && "border-ok bg-ok/10",
                  answered && isChosen && !isCorrect && "border-bad bg-bad/10",
                  answered && !isChosen && !isCorrect && "opacity-70",
                )}
              >
                <kbd className="mt-0.5 rounded border bg-muted px-1.5 font-mono text-xs">{i + 1}</kbd>
                <span className="whitespace-pre-wrap font-mono text-sm">{o.text}</span>
                {answered && isCorrect && <CheckCircle2 className="ml-auto size-4 shrink-0 text-ok" />}
                {answered && isChosen && !isCorrect && <XCircle className="ml-auto size-4 shrink-0 text-bad" />}
              </button>
            );
          })}
        </div>

        {!answered && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Confidence:</span>
            {([["sure", "Sure", "S"], ["fifty", "50-50", "F"], ["guess", "Guess", "G"]] as const).map(([v, l, k]) => (
              <button key={v} onClick={() => setConfidence((c) => (c === v ? null : v))} className={cn("rounded-full border px-2.5 py-0.5 text-xs", confidence === v ? "border-primary bg-primary/15" : "text-muted-foreground")}>
                {l} <kbd className="font-mono opacity-60">{k}</kbd>
              </button>
            ))}
            <Button variant="ghost" size="sm" className="ml-auto" onClick={() => submit(null)}>
              <HelpCircle /> I don&apos;t know <kbd className="font-mono text-xs opacity-60">0</kbd>
            </Button>
          </div>
        )}
      </div>

      {answered && (
        <div className="space-y-3">
          <div className={cn("flex flex-wrap items-center gap-2 rounded-xl border p-3", answered.correct ? "border-ok/40 bg-ok/5" : "border-bad/40 bg-bad/5")}>
            {answered.correct ? <CheckCircle2 className="size-5 text-ok" /> : <XCircle className="size-5 text-bad" />}
            <span className="font-semibold">{answered.correct ? "Correct" : answered.skipped ? "Skipped — added to Doubts" : "Not quite — added to Doubts"}</span>
            {!answered.synced && <span className="text-xs text-muted-foreground">(saving…)</span>}
            {answered.changes?.map((c) => <span key={c.nodeId} className="rounded-full bg-primary/15 px-2 py-0.5 text-xs text-primary">Topic now {c.to}</span>)}
            <div className="ml-auto flex gap-2">
              {answered.correct && !answered.doubtId && <Button size="sm" variant="outline" onClick={markNotSure}>Not sure → Doubts</Button>}
              <Button size="sm" onClick={() => void load()}>Next <ArrowRight /> <kbd className="font-mono text-xs opacity-60">N</kbd></Button>
            </div>
          </div>

          {showExplain && (
            <div className="space-y-3 rounded-xl border p-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Explanation</p>
                <ExplanationText className="mt-1" text={q.explanation} />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Why the others are wrong</p>
                <ul className="mt-1 space-y-2 text-sm">
                  {q.options.filter((o) => o.id !== q.correctOption).map((o) => {
                    const f = fb?.[o.id];
                    return (
                      <li key={o.id} className={cn("rounded-lg border p-2", answered.chosen === o.id && "border-bad/50")}>
                        <span className="font-mono">{o.text}</span>
                        {f?.misconceptionTitle && (
                          <span className="ml-2 rounded-full bg-warn/15 px-2 py-0.5 text-[11px] text-warn">
                            {f.lesson ? <Link href={`/topic/${f.lesson.split("#")[0]}`} className="hover:underline">{f.misconceptionTitle}</Link> : f.misconceptionTitle}
                          </span>
                        )}
                        <p className="mt-1 text-muted-foreground">{f?.whyWrong}</p>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => setShowExplain((x) => !x)}>{showExplain ? "Hide" : "Show"} explanation <kbd className="font-mono text-xs opacity-60">E</kbd></Button>
            {q.code && <Button size="sm" variant="outline" onClick={() => setPanel((p) => (p === "trace" ? null : "trace"))}><ListOrdered /> Trace mode <kbd className="font-mono text-xs opacity-60">T</kbd></Button>}
            {q.code && q.language && <Button size="sm" variant="outline" onClick={() => setPanel((p) => (p === "run" ? null : "run"))}><Play /> Run it yourself</Button>}
            <Button size="sm" variant="outline" disabled={!aiEnabled} title={aiEnabled ? "Ask the AI tutor" : "Needs an AI key (GROQ_API_KEY)"} onClick={() => router.push(`/tutor?question=${q.id}${answered.doubtId ? `&doubt=${answered.doubtId}` : ""}`)}><Bot /> Ask AI</Button>
            <Button size="sm" variant="outline" disabled={!answered.doubtId} title={answered.doubtId ? "" : "Notes attach to a doubt"} onClick={() => setPanel((p) => (p === "note" ? null : "note"))}><StickyNote /> Add note</Button>
            <Button size="sm" variant="ghost" onClick={() => setPanel((p) => (p === "report" ? null : "report"))}><Flag /> Report issue</Button>
            <Button size="sm" variant="ghost" className="ml-auto" onClick={() => setPanel((p) => (p === "help" ? null : "help"))}><Keyboard /> ?</Button>
          </div>

          {panel === "trace" && <TracePanel question={q} />}
          {panel === "run" && <RunPanel question={q} />}
          {panel === "note" && answered.doubtId && <NotePanel doubtId={answered.doubtId} />}
          {panel === "report" && <ReportPanel questionId={q.id} onDone={() => setPanel(null)} />}
        </div>
      )}
      {panel === "help" && <HelpPanel />}
    </div>
  );
}

function NotePanel({ doubtId }: { doubtId: number }) {
  const [text, setText] = useState("");
  const [reason, setReason] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const REASONS = ["concept gap", "trace slip", "language trap", "misread", "careless", "time pressure"];
  return (
    <div className="space-y-2 rounded-xl border p-3">
      <div className="flex flex-wrap gap-1">
        {REASONS.map((r) => (
          <button key={r} onClick={() => setReason(reason === r ? null : r)} className={cn("rounded-full border px-2 py-0.5 text-xs", reason === r && "border-primary bg-primary/15")}>{r}</button>
        ))}
      </div>
      <Textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Why did I get it wrong? What will I check next time?" />
      <Button size="sm" onClick={async () => {
        await enqueue("note", { doubtId, notes: text, userReason: reason });
        setSaved(true);
      }}>{saved ? "Saved" : "Save note"}</Button>
    </div>
  );
}

function ReportPanel({ questionId, onDone }: { questionId: string; onDone: () => void }) {
  const [kind, setKind] = useState("wrong_answer");
  const [note, setNote] = useState("");
  return (
    <div className="space-y-2 rounded-xl border p-3">
      <div className="flex flex-wrap gap-1">
        {[["wrong_answer", "Wrong answer"], ["unclear", "Unclear wording"], ["typo", "Typo"], ["other", "Other"]].map(([k, l]) => (
          <button key={k} onClick={() => setKind(k)} className={cn("rounded-full border px-2 py-0.5 text-xs", kind === k && "border-primary bg-primary/15")}>{l}</button>
        ))}
      </div>
      <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="What is wrong?" />
      <p className="text-xs text-muted-foreground">The question is hidden from practice until you approve, edit or reject it in /admin.</p>
      <Button size="sm" onClick={async () => {
        await fetch("/api/issues", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ questionId, kind, note }) });
        onDone();
      }}>Report</Button>
    </div>
  );
}

function HelpPanel() {
  const rows = [["1–4", "choose an option"], ["0", "I don't know (no penalty, goes to Doubts)"], ["S / F / G", "confidence: Sure / 50-50 / Guess"], ["N or Enter", "next question"], ["E", "show/hide explanation"], ["T", "trace mode"], ["?", "this help"]];
  return (
    <div className="rounded-xl border p-3 text-sm">
      <table><tbody>{rows.map(([k, v]) => <tr key={k}><td className="pr-4 font-mono">{k}</td><td>{v}</td></tr>)}</tbody></table>
    </div>
  );
}
