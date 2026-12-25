"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { ServedQuestion } from "@/lib/learner/session";
import { firstDivergence, type TraceStep } from "@/lib/trace/diverge";
import { Button } from "@/components/ui/button";
import { useFramePlayer, PlayerControls } from "@/components/viz/player";
import { cn } from "@/lib/utils";

/** `source` is set when the steps were recorded from the Python variant of this question (C++/Java have no recorder, D-039). */
type TraceData = { steps: TraceStep[] | null; watchedVars: string[]; lineTags: Record<string, string>; lessonFor: Record<string, string>; source?: { language: string; code: string } };

/**
 * Trace mode (SPEC §6.9): replay the recorded execution, or fill the variable table yourself. The app checks
 * each cell against the real trace, highlights the first wrong cell, and names the concept of that line.
 */
export function TracePanel({ question }: { question: ServedQuestion }) {
  const [data, setData] = useState<TraceData | null>(null);
  const [tab, setTab] = useState<"replay" | "mine">("mine");
  useEffect(() => {
    let live = true;
    fetch(`/api/questions/${question.id}/trace`).then((r) => r.json()).then((d) => live && setData(d)).catch(() => {});
    return () => { live = false; };
  }, [question.id]);

  if (!data) return <div className="h-24 animate-pulse rounded-xl bg-muted" />;
  const tags = Object.entries(question.lineTags);
  if (!data.steps?.length)
    return (
      <div className="space-y-2 rounded-xl border p-3 text-sm">
        <p className="text-muted-foreground">No recorded trace for this question (traces are recorded by running the Python version, and this one has none). The concept of each line:</p>
        <ul className="text-xs">{tags.map(([l, t]) => <li key={l}><span className="font-mono">line {l}</span>: {data.lessonFor[t] ? <Link className="text-brand underline" href={data.lessonFor[t]}>{t}</Link> : t}</li>)}</ul>
      </div>
    );

  return (
    <div className="space-y-3 rounded-xl border p-3">
      {data.source && (
        <p className="rounded-lg bg-info/10 px-2 py-1.5 text-xs">
          C++ and Java programs cannot be traced here, so this is the <b>recorded run of the Python version</b> of the same program: same steps, same output.
          Trace it below, then find the matching line in the {question.language === "java" ? "Java" : "C++"} code.
        </p>
      )}
      <div className="flex gap-1">
        {(["mine", "replay"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={cn("rounded-full border px-3 py-0.5 text-xs", tab === t && "border-primary bg-primary/15")}>{t === "mine" ? "Fill my trace" : "Replay the real trace"}</button>
        ))}
      </div>
      {tab === "replay" ? <Replay q={question} data={data as TraceData & { steps: TraceStep[] }} /> : <Mine q={question} data={data as TraceData & { steps: TraceStep[] }} />}
    </div>
  );
}

/** The traced program: the question's own highlighted code, or the Python variant's plain code when the trace came from it. */
function CodeWithLine({ q, line, source }: { q: ServedQuestion; line: number | null; source?: TraceData["source"] }) {
  const rows = source ? source.code.replace(/\n$/, "").split("\n").map((t) => ({ text: t })) : (q.codeHtml ?? []).map((html) => ({ html }));
  return (
    <pre className="code-lines max-h-72 overflow-auto rounded-lg border bg-code-bg py-2 font-mono text-[12px] leading-5">
      {source && <div className="px-3 pb-1 text-[11px] text-muted-foreground">Python version</div>}
      {rows.map((r, i) => (
        <div key={i} className={cn("flex px-3", line === i + 1 && "bg-primary/20")}>
          <span className="mr-3 w-6 shrink-0 select-none text-right text-muted-foreground/60">{i + 1}</span>
          {"html" in r ? <span dangerouslySetInnerHTML={{ __html: r.html || " " }} /> : <span className="whitespace-pre">{r.text || " "}</span>}
        </div>
      ))}
    </pre>
  );
}

function Replay({ q, data }: { q: ServedQuestion; data: TraceData & { steps: TraceStep[] } }) {
  const { steps, watchedVars: watched, lineTags } = data;
  const p = useFramePlayer(steps.length, 900);
  const s = steps[p.i];
  const out = steps.slice(0, p.i + 1).map((x) => x.out ?? "").join("");
  return (
    <div className="space-y-2">
      <CodeWithLine q={q} line={s.line} source={data.source} />
      <table className="w-full text-xs">
        <tbody>{watched.map((v) => <tr key={v}><td className="w-24 py-0.5 font-mono text-muted-foreground">{v}</td><td className="font-mono">{s.vars[v] ?? "—"}</td></tr>)}</tbody>
      </table>
      {out && <pre className="rounded bg-muted p-2 font-mono text-xs">{out}</pre>}
      <PlayerControls p={p} label={<>after line {s.line}{lineTags[String(s.line)] ? ` · ${lineTags[String(s.line)]}` : ""}</>} />
    </div>
  );
}

function Mine({ q, data }: { q: ServedQuestion; data: TraceData & { steps: TraceStep[] } }) {
  const steps = data.steps;
  const watched = data.watchedVars;
  const limit = Math.min(steps.length, 60);
  const [cells, setCells] = useState<Record<string, string>>({});
  const [result, setResult] = useState<ReturnType<typeof firstDivergence> | "ok" | null>(null);
  const key = (i: number, v: string) => `${i}:${v}`;
  const mine = useMemo(() => steps.slice(0, limit).map((s, i) => ({ line: s.line, vars: Object.fromEntries(watched.map((v) => [v, cells[key(i, v)] ?? ""])) })), [cells, steps, limit, watched]);
  const div = result && result !== "ok" ? result : null;
  const tag = div ? data.lineTags[String(div.line)] : null;

  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground">Write each watched variable&apos;s value AFTER the line runs (Python repr: lists like [1, 2], strings like &apos;ab&apos;). Leave a cell empty to copy the row above.</p>
      <div className="grid gap-2 lg:grid-cols-2">
        <CodeWithLine q={q} line={div?.line ?? null} source={data.source} />
        <div className="max-h-80 overflow-auto rounded-lg border">
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-card"><tr><th className="px-2 py-1 text-left">#</th><th className="px-2 py-1 text-left">line</th>{watched.map((v) => <th key={v} className="px-2 py-1 text-left font-mono">{v}</th>)}</tr></thead>
            <tbody>
              {steps.slice(0, limit).map((s, i) => (
                <tr key={i} className={cn(div?.step === i && "bg-bad/10")}>
                  <td className="px-2 text-muted-foreground">{i + 1}</td>
                  <td className="px-2 font-mono">{s.line}</td>
                  {watched.map((v) => (
                    <td key={v} className="p-0.5">
                      <input
                        aria-label={`step ${i + 1} ${v}`}
                        value={cells[key(i, v)] ?? ""}
                        placeholder={i > 0 ? (cells[key(i - 1, v)] ?? "") : ""}
                        onChange={(e) => { setCells((c) => ({ ...c, [key(i, v)]: e.target.value })); setResult(null); }}
                        className={cn("w-full min-w-16 rounded border bg-background px-1 py-0.5 font-mono", div?.step === i && div.variable === v && "border-bad ring-1 ring-bad")}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" onClick={() => {
          // Empty cells inherit the row above, like a hand trace.
          const filled = mine.map((row, i) => ({ ...row, vars: Object.fromEntries(watched.map((v) => {
            let j = i; while (j >= 0 && !(cells[key(j, v)] ?? "").trim()) j--;
            return [v, j >= 0 ? cells[key(j, v)] : ""];
          })) }));
          const d = firstDivergence(steps.slice(0, limit), filled, watched);
          setResult(d ?? "ok");
        }}>Check my trace</Button>
        {result === "ok" && <span className="text-sm text-ok">Your trace matches the real execution{steps.length > limit ? ` (first ${limit} steps)` : ""}.</span>}
        {div && (
          <span className="text-sm">
            First difference at step {div.step + 1}, line {div.line}: <span className="font-mono">{div.variable}</span> should be <span className="font-mono text-ok">{div.expected}</span>{div.got ? <> (you wrote <span className="font-mono text-bad">{div.got}</span>)</> : null}.
            {tag && <> Concept: {data.lessonFor[tag] ? <Link className="text-brand underline" href={data.lessonFor[tag]}>{tag}</Link> : <b>{tag}</b>} — re-read that part of the lesson.</>}
          </span>
        )}
      </div>
    </div>
  );
}
