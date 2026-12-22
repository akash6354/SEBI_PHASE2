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
const DIFF_COLOR: Record<string, string> = { easy: "text-easy", medium: "text-medium", hard: "text-hard", exam_plus: "text-hard" };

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
  if (loading && !q) return <div className="mx-auto h-72 max-w-3xl animate-pulse rounded-xl bg-muted" />;

  if (!q) {
    const o = info?.outcome;
    return (
      <div className="mx-auto max-w-xl space-y-5 py-10 text-center">
        <p className="text-sm text-muted-foreground">{info?.title ?? "Session"} finished</p>
        {info && info.answered > 0 && (
          <p className="text-5xl font-semibold">{info.correct}<span className="text-2xl text-muted-foreground"> of {info.answered} correct</span></p>
        )}
        {o ? <p className="text-lg">{o.message}</p> : <p className="text-muted-foreground">There are no more unseen questions in this set right now.</p>}
        {o?.changes?.map((c) => <p key={c.nodeId} className="text-sm">The topic moved from {c.from.replace("_", " ")} to <b>{c.to.replace("_", " ")}</b>.</p>)}
        <div className="flex justify-center gap-2 pt-2">
          <Button size="lg" onClick={() => router.push(back)}>Continue</Button>
          <Button size="lg" variant="outline" onClick={() => router.push("/doubts")}>Review my doubts</Button>
        </div>
      </div>
    );
  }

  const fb = answered ? q.feedback : null;
  const pace = info?.targetSecondsPerQuestion;
  const codeOptions = !!q.code;
  // Long programs: code on the left, question and options pinned on the right (wide screens only).
  const wide = (q.codeHtml?.length ?? 0) > 14;
  const progressPct = info?.target ? Math.min(100, (info.answered / info.target) * 100) : null;

  return (
    <div className={cn("mx-auto space-y-4", wide ? "max-w-6xl" : "max-w-3xl")}>
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <Link href={back} className="min-w-0 truncate hover:text-foreground" title="Leave this session; your answers are saved">← {info?.title ?? "Back"}</Link>
          <span className="ml-auto tabular-nums">{info?.target ? `Question ${Math.min(q.index, info.target)} of ${info.target}` : `Question ${q.index}`}</span>
          {info && info.answered > 0 && <span className="tabular-nums">{info.correct} correct</span>}
          <span className="flex items-center gap-1 tabular-nums" title={pace ? `Target ${pace} seconds a question` : "Time on this question"}>
            <Timer className="size-3.5" />
            <span className={cn(pace && elapsed > pace && "text-bad")}>{Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, "0")}</span>
            {pace ? <span className="text-xs">/ {pace}s</span> : null}
          </span>
        </div>
        {progressPct !== null && (
          <div className="h-1 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={info?.answered} aria-valuemax={info?.target} aria-label="Session progress">
            <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${progressPct}%` }} />
          </div>
        )}
      </div>

      <div className={cn("grid grid-cols-[minmax(0,1fr)] gap-4 rounded-xl border bg-card p-5 md:p-6", wide && "lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:items-start lg:gap-6")}>
        <div className={cn("order-2", wide && "lg:order-none lg:min-w-0")}>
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
        </div>
        <div className={cn("contents", wide && "lg:sticky lg:top-20 lg:block lg:max-h-[calc(100dvh-6rem)] lg:space-y-4 lg:overflow-y-auto")}>
          <div className="order-1">
            <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              {q.language && <span className="rounded-md bg-primary/15 px-2 py-0.5 font-medium text-brand">{LANG_LABEL[q.language] ?? q.language}</span>}
              <span>{q.typeLabel}</span>
              <span className={cn("font-medium", DIFF_COLOR[q.difficulty])}>{DIFF_LABEL[q.difficulty] ?? q.difficulty}</span>
              <span className="min-w-0 truncate">{q.nodeTitle}</span>
            </div>
            {q.reason && <p className="mb-3 rounded-md bg-info/10 px-2.5 py-1.5 text-xs text-info">{q.reason}</p>}
            <p className="whitespace-pre-wrap text-base leading-relaxed">{q.stem}</p>
          </div>
          <div className="order-3 space-y-3">
            <div className="grid gap-2" role="radiogroup" aria-label="Options">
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
                      "flex items-start gap-3 rounded-lg border px-3.5 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary",
                      !answered && "hover:border-primary/70 hover:bg-primary/5",
                      answered && isCorrect && "border-ok bg-ok/10",
                      answered && isChosen && !isCorrect && "border-bad bg-bad/10",
                      answered && !isChosen && !isCorrect && "opacity-60",
                    )}
                  >
                    <kbd className="grid size-6 shrink-0 place-items-center rounded-md border bg-muted text-xs tabular-nums text-muted-foreground">{i + 1}</kbd>
                    <span className={cn("mt-0.5 min-w-0 whitespace-pre-wrap break-words", codeOptions ? "font-mono text-sm" : "text-[15px]")}>{o.text}</span>
                    {answered && isCorrect && <CheckCircle2 className="ml-auto size-4 shrink-0 text-ok" />}
                    {answered && isChosen && !isCorrect && <XCircle className="ml-auto size-4 shrink-0 text-bad" />}
                  </button>
                );
              })}
            </div>

            {!answered && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="text-xs text-muted-foreground">How sure are you?</span>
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
            {answered && (
                <div className={cn("flex flex-wrap items-center gap-2 rounded-lg border p-3", answered.correct ? "border-ok/40 bg-ok/5" : "border-bad/40 bg-bad/5")}>
                  {answered.correct ? <CheckCircle2 className="size-5 text-ok" /> : <XCircle className="size-5 text-bad" />}
                  <span className="font-semibold">{answered.correct ? "Correct" : answered.skipped ? "Skipped. It is in your doubts now." : "Not this time. It is in your doubts now."}</span>
                  {!answered.synced && <span className="text-xs text-muted-foreground">Saving…</span>}
                  {answered.changes?.map((c) => <span key={c.nodeId} className="rounded-full bg-primary/15 px-2 py-0.5 text-xs text-brand">Topic is now {c.to.replace("_", " ")}</span>)}
                  <div className="ml-auto flex gap-2">
                    {answered.correct && !answered.doubtId && <Button size="sm" variant="outline" onClick={markNotSure}>I guessed: add to doubts</Button>}
                    <Button size="sm" onClick={() => void load()}>Next <ArrowRight /> <kbd className="font-mono text-xs opacity-60">N</kbd></Button>
                  </div>
                </div>
            )}
          </div>
        </div>
      </div>

      {answered && (
        <div className="space-y-3">
          {showExplain && (
            <div className="space-y-5 rounded-xl border bg-card p-5">
              <div>
                <h2 className="text-lg font-semibold">Why this is the answer</h2>
                <ExplanationText className="mt-1 max-w-[70ch] text-[1.0625rem] leading-7" text={q.explanation} />
              </div>
              <div>
                <h2 className="text-lg font-semibold">Why the others are wrong</h2>
                <ul className="mt-1 space-y-2 text-sm">
                  {q.options.filter((o) => o.id !== q.correctOption).map((o) => {
                    const f = fb?.[o.id];
                    return (
                      <li key={o.id} className={cn("rounded-lg border p-2", answered.chosen === o.id && "border-bad/50")}>
                        <span className={cn(codeOptions && "font-mono")}>{o.text}</span>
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
            <Button size="sm" variant="ghost" className="ml-auto" onClick={() => setPanel((p) => (p === "help" ? null : "help"))}><Keyboard /> Shortcuts</Button>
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
