"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { diffWords } from "diff";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { enqueue } from "@/lib/offline/queue";
import { wordCount, wpm as calcWpm, type CheckResult } from "@/lib/writing/checks";
import type { Feedback } from "@/lib/writing/grade";
import type { Rubric } from "@/lib/writing/content";
import { Markdown, MarkdownInline } from "@/components/markdown";

type Kind = "essay" | "precis" | "comprehension";
type Version = { id: number; version: number; text: string; wordCount: number; wpm: number | null; createdAt: string; checks: CheckResult | null; feedback: Feedback | null; scores: { total: number; max: number; self?: boolean } | null; parentId: number | null };
type Q = { q: string; marks: number; wordLimit?: number; modelAnswer: string; keyPoints: string[] };

const SEP = "\n\n";
const joinAnswers = (qs: string[]) => qs.map((a, i) => `Q${i + 1}. ${a.trim()}`).join(SEP);
const splitAnswers = (text: string, n: number) => {
  const parts = text.split(/\n\n(?=Q\d+\. )/).map((p) => p.replace(/^Q\d+\.\s*/, ""));
  return Array.from({ length: n }, (_, i) => parts[i] ?? "");
};

export function WritingTask(props: {
  task: { id: string; kind: Kind; content: Record<string, unknown> };
  minutes: number;
  wordTarget?: number;
  wordLimit?: number;
  rubric: Rubric;
  draft: string;
  versions: Version[];
  initialView: number | null;
  pasteGuard: boolean;
  aiEnabled: boolean;
}) {
  const { task, rubric } = props;
  const c = task.content;
  const questions = (c.questions as Q[] | undefined) ?? [];
  const [versions, setVersions] = useState<Version[]>(props.versions);
  const [view, setView] = useState<number | null>(props.initialView ?? (props.versions[0]?.id ?? null));
  const [mode, setMode] = useState<"write" | "feedback">(props.initialView || (props.versions.length && !props.draft) ? "feedback" : "write");
  const [parentId, setParentId] = useState<number | null>(null);

  const current = versions.find((v) => v.id === view) ?? null;

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <Link href={`/writing?tab=${task.kind}`} className="text-muted-foreground hover:underline">← Writing Lab</Link>
        <span className="rounded-full bg-muted px-2 py-0.5 text-xs">{task.kind}</span>
        <div className="ml-auto flex gap-1">
          <Button size="sm" variant={mode === "write" ? "default" : "outline"} onClick={() => setMode("write")}>Write</Button>
          <Button size="sm" variant={mode === "feedback" ? "default" : "outline"} disabled={!versions.length} onClick={() => setMode("feedback")}>Feedback & versions ({versions.length})</Button>
        </div>
      </div>

      <Prompt task={task} />

      {mode === "write" ? (
        <Editor
          {...props}
          questions={questions}
          initial={parentId ? (versions.find((v) => v.id === parentId)?.text ?? props.draft) : props.draft}
          parentId={parentId}
          onSubmitted={(v) => { setVersions((vs) => [v, ...vs]); setView(v.id); setMode("feedback"); setParentId(null); }}
        />
      ) : current ? (
        <FeedbackView
          v={current}
          versions={versions}
          rubric={rubric}
          kind={task.kind}
          content={c}
          aiEnabled={props.aiEnabled}
          onSelect={setView}
          onRewrite={() => { setParentId(current.id); setMode("write"); }}
          onSelfScored={(scores) => setVersions((vs) => vs.map((x) => (x.id === current.id ? { ...x, scores } : x)))}
        />
      ) : null}
    </div>
  );
}

function Prompt({ task }: { task: { kind: Kind; content: Record<string, unknown> } }) {
  const c = task.content;
  const [hints, setHints] = useState(false);
  if (task.kind === "essay")
    return (
      <div className="rounded-xl border p-4">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">Essay · {String(c.essayType)}</p>
        <p className="mt-1 text-lg font-medium">{String(c.topic)}</p>
        <button className="mt-2 text-xs text-primary underline" onClick={() => setHints((h) => !h)}>{hints ? "Hide" : "Show"} outline hints</button>
        {hints && <ul className="mt-1 list-disc pl-5 text-sm">{(c.outlineHints as string[]).map((h) => <li key={h}>{h}</li>)}</ul>}
      </div>
    );
  return (
    <div className="rounded-xl border p-4">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{task.kind === "precis" ? "Write a précis (about one-third of the passage) with a title on the first line" : "Read the passage and answer in your own words"}</p>
      <p className="mt-1 font-medium">{String(c.title)}</p>
      <p className="mt-2 max-h-80 select-none overflow-auto whitespace-pre-wrap text-sm leading-7" onCopy={(e) => e.preventDefault()}>{String(c.passage)}</p>
      <p className="mt-1 text-xs text-muted-foreground">{String(c.passage).split(/\s+/).length} words</p>
    </div>
  );
}

function Editor(props: {
  task: { id: string; kind: Kind };
  minutes: number; wordTarget?: number; wordLimit?: number; pasteGuard: boolean;
  questions: Q[]; initial: string; parentId: number | null;
  onSubmitted: (v: Version) => void;
}) {
  const { task, questions } = props;
  const isRC = task.kind === "comprehension";
  const [text, setText] = useState(isRC ? "" : props.initial);
  const [answers, setAnswers] = useState<string[]>(isRC ? splitAnswers(props.initial, questions.length) : []);
  const [guard, setGuard] = useState(props.pasteGuard);
  const [secs, setSecs] = useState(0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const typing = useRef({ active: 0, last: 0, startWords: wordCount(props.initial) });
  const lastSaved = useRef(props.initial);
  const full = isRC ? joinAnswers(answers) : text;
  const wc = wordCount(isRC ? answers.join(" ") : task.kind === "precis" ? text.split("\n").slice(1).join(" ") : text);

  useEffect(() => { const t = setInterval(() => setSecs((s) => s + 1), 1000); return () => clearInterval(t); }, []);
  // Autosave every few seconds (server-side, offline-queued).
  useEffect(() => {
    const t = setInterval(() => {
      if (full !== lastSaved.current && full.trim()) { lastSaved.current = full; void enqueue("writing_draft", { taskId: task.id, text: full }); }
    }, 5000);
    return () => clearInterval(t);
  }, [full, task.id]);

  const onKey = () => {
    const now = Date.now();
    const t = typing.current;
    if (t.last && now - t.last < 5000) t.active += now - t.last; // only count active typing time
    t.last = now;
  };
  const curWpm = calcWpm(Math.max(0, wordCount(full) - typing.current.startWords), typing.current.active);
  const remaining = props.minutes * 60 - secs;
  const editorProps = {
    spellCheck: false, autoCorrect: "off", autoComplete: "off", autoCapitalize: "off",
    onKeyDown: onKey,
    onPaste: (e: React.ClipboardEvent) => { if (guard) { e.preventDefault(); setErr("Paste is disabled (exam conditions). Toggle it below if you need it."); } },
    onDrop: (e: React.DragEvent) => { if (guard) e.preventDefault(); },
  } as const;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3 rounded-xl border px-3 py-2 text-sm">
        <span className={cn("font-mono", remaining < 0 && "text-bad")}>{remaining < 0 ? "+" : ""}{Math.floor(Math.abs(remaining) / 60)}:{String(Math.abs(remaining) % 60).padStart(2, "0")}</span>
        <span className="text-muted-foreground">of {props.minutes} min</span>
        <span className={cn("font-mono", props.wordLimit && wc > props.wordLimit && "text-bad")}>{wc} words</span>
        {props.wordTarget && <span className="text-muted-foreground">target {props.wordTarget}{props.wordLimit ? ` · limit ${props.wordLimit}` : ""}</span>}
        {props.wordTarget && <div className="h-1.5 w-32 overflow-hidden rounded bg-muted"><div className={cn("h-full", props.wordLimit && wc > props.wordLimit ? "bg-bad" : "bg-primary")} style={{ width: `${Math.min(100, (wc / (props.wordLimit ?? props.wordTarget)) * 100)}%` }} /></div>}
        <span className="ml-auto text-muted-foreground">{curWpm ? `${curWpm} wpm` : ""}</span>
      </div>
      {isRC ? (
        <div className="space-y-3">
          {questions.map((q, i) => (
            <div key={i} className="space-y-1">
              <p className="text-sm font-medium">Q{i + 1}. {q.q} <span className="text-xs text-muted-foreground">({q.marks} marks{q.wordLimit ? `, ≤ ${q.wordLimit} words` : ""})</span></p>
              <textarea {...editorProps} value={answers[i]} onChange={(e) => setAnswers((a) => a.map((x, j) => (j === i ? e.target.value : x)))} rows={4} className="w-full rounded-lg border bg-background p-3 text-[15px] leading-7" />
              <p className={cn("text-right text-xs", q.wordLimit && wordCount(answers[i]) > q.wordLimit ? "text-bad" : "text-muted-foreground")}>{wordCount(answers[i])} words</p>
            </div>
          ))}
        </div>
      ) : (
        <textarea
          {...editorProps}
          aria-label="Your answer"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={task.kind === "essay" ? 20 : 12}
          placeholder={task.kind === "precis" ? "Title on the first line\nYour précis…" : "Write your essay…"}
          className="w-full rounded-xl border bg-background p-4 text-[15px] leading-7"
        />
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button disabled={busy || wc < 5} onClick={async () => {
          setBusy(true); setErr(null);
          try {
            const clientId = crypto.randomUUID();
            const r = await fetch("/api/writing/submit", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ taskId: task.id, text: full, wpm: curWpm || null, parentId: props.parentId, clientId }) });
            const j = await r.json();
            if (!r.ok) throw new Error(j.error);
            props.onSubmitted({ id: j.id, version: j.version, text: full, wordCount: j.checks.wordCount, wpm: curWpm || null, createdAt: new Date().toISOString(), checks: j.checks, feedback: j.feedback, scores: j.feedback ? { total: j.feedback.total, max: j.feedback.max } : null, parentId: props.parentId });
            if (j.aiError) setErr(j.aiError);
          } catch (e) {
            setErr(navigator.onLine ? `Could not submit: ${e instanceof Error ? e.message : e}` : "You are offline. Your draft is saved and will sync; submit for feedback when back online.");
          } finally { setBusy(false); }
        }}>{busy ? "Checking…" : props.parentId ? "Submit rewrite" : "Submit for feedback"}</Button>
        <label className="flex items-center gap-1 text-xs text-muted-foreground"><input type="checkbox" checked={guard} onChange={(e) => setGuard(e.target.checked)} /> block paste</label>
        <span className="text-xs text-muted-foreground">Autosaves every 5 s</span>
        {err && <span className="text-sm text-warn">{err}</span>}
      </div>
    </div>
  );
}

function FeedbackView({ v, versions, rubric, kind, content, aiEnabled, onSelect, onRewrite, onSelfScored }: {
  v: Version; versions: Version[]; rubric: Rubric; kind: Kind; content: Record<string, unknown>; aiEnabled: boolean;
  onSelect: (id: number) => void; onRewrite: () => void; onSelfScored: (s: { total: number; max: number; self: boolean }) => void;
}) {
  const fb = v.feedback;
  const ch = v.checks;
  const parent = versions.find((x) => x.id === v.parentId) ?? versions.find((x) => x.version === v.version - 1);
  const [compare, setCompare] = useState<number | null>(parent?.id ?? null);
  const other = versions.find((x) => x.id === compare);
  const diff = useMemo(() => (other ? diffWords(other.text, v.text) : []), [other, v.text]);
  const questions = (content.questions as Q[] | undefined) ?? [];

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3 rounded-xl border p-4">
          <p className="text-lg font-semibold">Version {v.version}</p>
          {v.scores ? <p className="text-2xl font-semibold">{v.scores.total}<span className="text-base text-muted-foreground">/{v.scores.max}</span>{v.scores.self && <span className="ml-1 text-xs text-muted-foreground">(self-graded)</span>}</p> : <p className="text-sm text-muted-foreground">Not scored yet</p>}
          {parent?.scores && v.scores && <span className={cn("rounded-full px-2 py-0.5 text-sm", v.scores.total >= parent.scores.total ? "bg-ok/15 text-ok" : "bg-bad/15 text-bad")}>{v.scores.total - parent.scores.total >= 0 ? "+" : ""}{(v.scores.total - parent.scores.total).toFixed(1)} vs v{parent.version}</span>}
          <Button className="ml-auto" onClick={onRewrite}>Rewrite this</Button>
        </div>

        {fb ? (
          <div className="space-y-3 rounded-xl border p-4">
            <table className="w-full text-sm"><tbody>{fb.criteria.map((c) => (
              <tr key={c.id} className="border-b align-top last:border-0"><td className="py-1.5 pr-2 font-medium">{rubric.criteria.find((r) => r.id === c.id)?.label ?? c.id.toUpperCase()}</td><td className="whitespace-nowrap py-1.5 pr-2 font-mono">{c.score}/{c.max}</td><td className="py-1.5 text-muted-foreground"><MarkdownInline text={c.justification} /></td></tr>
            ))}</tbody></table>
            <div className="grid gap-3 md:grid-cols-2">
              <div><p className="text-xs font-semibold uppercase text-muted-foreground">Strengths</p><ul className="list-disc pl-5 text-sm">{fb.strengths.map((s) => <li key={s}><MarkdownInline text={s} /></li>)}</ul></div>
              <div><p className="text-xs font-semibold uppercase text-muted-foreground">Top 3 improvements</p><ol className="list-decimal pl-5 text-sm">{fb.improvements.map((s) => <li key={s}><MarkdownInline text={s} /></li>)}</ol></div>
            </div>
            {fb.corrections.length > 0 && (
              <div><p className="text-xs font-semibold uppercase text-muted-foreground">Corrections ({fb.corrections.length})</p>
                <ul className="mt-1 space-y-1 text-sm">{fb.corrections.map((x, i) => <li key={i}><span className="text-bad line-through">{x.original}</span> → <span className="text-ok">{x.corrected}</span> <span className="rounded-full bg-muted px-1.5 text-[11px]">{x.category}</span> <span className="text-muted-foreground"><MarkdownInline text={x.explanation} /></span></li>)}</ul>
              </div>
            )}
            <details><summary className="cursor-pointer text-sm font-medium">Model rewrite</summary><Markdown className="mt-2 leading-7" text={fb.modelRewrite} /></details>
          </div>
        ) : (
          <SelfGrade v={v} rubric={rubric} kind={kind} questions={questions} aiEnabled={aiEnabled} onSaved={onSelfScored} />
        )}

        <div className="rounded-xl border p-4">
          <p className="mb-1 text-xs font-semibold uppercase text-muted-foreground">Model answer & key points</p>
          {kind === "essay" && (content.modelEssay ? <p className="whitespace-pre-wrap text-sm">{String(content.modelEssay)}</p> : <ul className="list-disc pl-5 text-sm">{(content.outlineHints as string[]).map((h) => <li key={h}>{h}</li>)}</ul>)}
          {kind === "precis" && <><p className="font-medium">{String(content.modelTitle)}</p><p className="whitespace-pre-wrap text-sm">{String(content.modelPrecis)}</p><ul className="mt-2 list-disc pl-5 text-sm">{(content.keyPoints as string[]).map((k) => <li key={k}>{k}</li>)}</ul></>}
          {kind === "comprehension" && <ol className="list-decimal space-y-1 pl-5 text-sm">{questions.map((q) => <li key={q.q}>{q.modelAnswer} <span className="text-xs text-muted-foreground">Key points: {q.keyPoints.join("; ")}</span></li>)}</ol>}
        </div>

        {other && (
          <div className="rounded-xl border p-4">
            <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">Changes from v{other.version} to v{v.version}</p>
            <p className="whitespace-pre-wrap text-sm leading-7">{diff.map((d, i) => <span key={i} className={cn(d.added && "bg-ok/20", d.removed && "bg-bad/20 line-through")}>{d.value}</span>)}</p>
          </div>
        )}
        <details className="rounded-xl border p-4"><summary className="cursor-pointer text-sm font-medium">Your text (v{v.version})</summary><p className="mt-2 whitespace-pre-wrap text-sm leading-7">{v.text}</p></details>
      </div>

      <aside className="space-y-4">
        {ch && (
          <div className="rounded-xl border p-4 text-sm">
            <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">Checks</p>
            <ul className="space-y-1">
              <li>Words: <b>{ch.wordCount}</b>{ch.target ? ` / target ${ch.target}` : ""}{ch.limit ? ` / limit ${ch.limit}` : ""}</li>
              {ch.compressionRatio !== undefined && <li>Compression: <b className={ch.compressionOk ? "text-ok" : "text-warn"}>{Math.round(ch.compressionRatio * 100)}%</b> of passage</li>}
              {ch.titlePresent !== undefined && <li>Title: {ch.titlePresent ? <span className="text-ok">yes</span> : <span className="text-bad">missing</span>}</li>}
              <li>Lifted phrases: <b className={ch.lifted.length ? "text-bad" : "text-ok"}>{ch.lifted.length}</b></li>
              <li>Sentences: {ch.sentenceCount} (avg {ch.avgSentenceLength} words), long: {ch.longSentences.length}</li>
              <li>Passive: {ch.passive.count}</li>
              {ch.repeated.length > 0 && <li>Repeated: {ch.repeated.slice(0, 5).map((r) => `${r.word}×${r.count}`).join(", ")}</li>}
              {v.wpm ? <li>Typing speed: {v.wpm} wpm</li> : null}
            </ul>
            {ch.lifted.length > 0 && <ul className="mt-2 space-y-1 text-xs text-bad">{ch.lifted.map((l) => <li key={l}>“{l}”</li>)}</ul>}
            {ch.notes.length > 0 && <ul className="mt-2 list-disc pl-4 text-xs text-warn">{ch.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
          </div>
        )}
        <div className="rounded-xl border p-4 text-sm">
          <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">Versions</p>
          <ul className="space-y-1">{versions.map((x) => (
            <li key={x.id} className="flex items-center gap-2">
              <button onClick={() => onSelect(x.id)} className={cn("hover:underline", x.id === v.id && "font-semibold text-primary")}>v{x.version}</button>
              <span className="text-xs text-muted-foreground">{x.scores ? `${x.scores.total}/${x.scores.max}` : "—"} · {x.wordCount}w</span>
              {x.id !== v.id && <button onClick={() => setCompare(x.id)} className={cn("ml-auto text-xs underline", compare === x.id && "text-primary")}>diff</button>}
            </li>
          ))}</ul>
        </div>
      </aside>
    </div>
  );
}

/** Without an API key: rubric checklist for self-grading (SPEC §7.4). */
function SelfGrade({ v, rubric, kind, questions, aiEnabled, onSaved }: { v: Version; rubric: Rubric; kind: Kind; questions: Q[]; aiEnabled: boolean; onSaved: (s: { total: number; max: number; self: boolean }) => void }) {
  const rows = kind === "comprehension" ? questions.map((q, i) => ({ id: `q${i + 1}`, label: `Q${i + 1}`, max: q.marks, guide: `Key points: ${q.keyPoints.join("; ")}` })) : rubric.criteria;
  const [scores, setScores] = useState<Record<string, number>>({});
  const [saved, setSaved] = useState(false);
  const total = Object.values(scores).reduce((a, b) => a + b, 0);
  const max = rows.reduce((a, r) => a + r.max, 0);
  return (
    <div className="space-y-3 rounded-xl border p-4">
      <p className="text-sm">{aiEnabled ? "AI grading was unavailable for this version." : "No API key is set, so grade yourself against the rubric. Compare with the model answer and key points below."}</p>
      <table className="w-full text-sm"><tbody>{rows.map((r) => (
        <tr key={r.id} className="border-b align-top last:border-0">
          <td className="py-1.5 pr-2"><p className="font-medium">{r.label}</p><p className="text-xs text-muted-foreground">{r.guide}</p></td>
          <td className="py-1.5"><input type="number" min={0} max={r.max} step={0.5} value={scores[r.id] ?? ""} onChange={(e) => { setSaved(false); setScores((s) => ({ ...s, [r.id]: Math.min(r.max, Math.max(0, Number(e.target.value))) })); }} className="w-16 rounded border bg-background px-1" /> <span className="text-xs text-muted-foreground">/ {r.max}</span></td>
        </tr>
      ))}</tbody></table>
      <div className="flex items-center gap-2">
        <Button size="sm" onClick={async () => {
          await fetch("/api/writing/self-score", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ submissionId: v.id, scores }) });
          setSaved(true); onSaved({ total, max, self: true });
        }}>Save self-grade ({total}/{max})</Button>
        {saved && <span className="text-sm text-ok">Saved</span>}
      </div>
    </div>
  );
}
