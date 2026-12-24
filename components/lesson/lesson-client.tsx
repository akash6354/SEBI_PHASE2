"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { enqueue } from "@/lib/offline/queue";
import { ChevronLeft, ChevronRight, Play, Pause, SkipBack, SkipForward, CheckCircle2 } from "lucide-react";

type SectionInfo = { id: string; title: string; kind: string };
type Ctx = {
  nodeId: string;
  active: string;
  setActive: (id: string) => void;
  opened: Set<string>;
  stepped: Set<string>;
  markExample: (id: string) => void;
  /** In re-teach mode only these sections are shown. */
  visible: Set<string> | null;
};
const LessonCtx = createContext<Ctx | null>(null);
export const useLesson = () => useContext(LessonCtx);

function report(nodeId: string, p: { sectionId?: string; exampleId?: string }) {
  // Goes through the offline queue: works offline and syncs later.
  void enqueue("lesson_progress", { nodeId, ...p });
}

/** Section tabs + progress tracking (sections opened, worked examples stepped through). */
export function LessonShell({
  nodeId, sections, initialOpened, initialStepped, focusSections, children,
}: {
  nodeId: string;
  sections: SectionInfo[];
  initialOpened: string[];
  initialStepped: string[];
  focusSections?: string[] | null;
  children: ReactNode;
}) {
  const visible = useMemo(() => (focusSections && focusSections.length ? new Set(focusSections) : null), [focusSections]);
  const shown = sections.filter((s) => !visible || visible.has(s.id));
  const [active, setActiveState] = useState(shown[0]?.id ?? "");
  const [opened, setOpened] = useState(() => new Set(initialOpened));
  const [stepped, setStepped] = useState(() => new Set(initialStepped));

  const setActive = useCallback((id: string) => {
    setActiveState(id);
    window.scrollTo({ top: Math.max(0, (document.getElementById("lesson-top")?.offsetTop ?? 0) - 60), behavior: "smooth" });
  }, []);

  // Deep links (#section-id) open that section, e.g. from a trace-mode concept link.
  useEffect(() => {
    const h = decodeURIComponent(window.location.hash.slice(1));
    if (h && sections.some((s) => s.id === h) && (!visible || visible.has(h))) setActiveState(h);
  }, [sections, visible]);

  useEffect(() => {
    if (!active || opened.has(active)) return;
    setOpened((o) => new Set(o).add(active));
    report(nodeId, { sectionId: active });
  }, [active, opened, nodeId]);

  const markExample = useCallback((id: string) => {
    setStepped((s) => {
      if (s.has(id)) return s;
      report(nodeId, { exampleId: id });
      return new Set(s).add(id);
    });
  }, [nodeId]);

  const idx = shown.findIndex((s) => s.id === active);
  const prev = idx > 0 ? shown[idx - 1] : null;
  const next = idx >= 0 && idx < shown.length - 1 ? shown[idx + 1] : null;

  // Left/right arrow keys move between sections (ignored while typing).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.altKey || e.ctrlKey || e.metaKey || t?.closest("input,textarea,select,[contenteditable=true]")) return;
      if (e.key === "ArrowRight" && next) setActive(next.id);
      if (e.key === "ArrowLeft" && prev) setActive(prev.id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev, setActive]);

  return (
    <LessonCtx.Provider value={{ nodeId, active, setActive, opened, stepped, markExample, visible }}>
      <div id="lesson-top" className="scrollbar-none -mx-1 flex gap-1 overflow-x-auto border-b px-1 no-print" role="tablist" aria-label="Lesson sections">
        {shown.map((s, i) => (
          <button
            key={s.id}
            role="tab"
            aria-selected={active === s.id}
            onClick={() => setActive(s.id)}
            className={cn(
              "-mb-px flex shrink-0 items-center gap-1.5 border-b-2 px-2.5 py-2 text-sm",
              active === s.id ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {opened.has(s.id) ? <CheckCircle2 className="size-3.5 text-ok" aria-label="read" /> : <span className="text-xs tabular-nums text-muted-foreground">{i + 1}</span>}
            {s.title}
          </button>
        ))}
      </div>
      <div className="prose-lesson">{children}</div>
      <div className="mt-8 flex items-stretch gap-3 border-t pt-4 no-print">
        {prev ? (
          <button onClick={() => setActive(prev.id)} className="flex min-w-0 items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-muted-foreground hover:bg-muted hover:text-foreground">
            <ChevronLeft className="size-4 shrink-0" /><span className="truncate">{prev.title}</span>
          </button>
        ) : <span />}
        <span className="ml-auto self-center text-xs tabular-nums text-muted-foreground">{idx + 1} of {shown.length}</span>
        {next ? (
          <button onClick={() => setActive(next.id)} className="flex min-w-0 items-center gap-2 rounded-lg bg-primary px-4 py-2 text-left text-sm font-medium text-primary-foreground hover:brightness-105">
            <span className="min-w-0"><span className="block text-xs opacity-75">Next</span><span className="block truncate">{next.title}</span></span><ChevronRight className="size-4 shrink-0" />
          </button>
        ) : <span className="self-center text-sm text-muted-foreground">End of the lesson. Practise it from the panel.</span>}
      </div>
    </LessonCtx.Provider>
  );
}

export function SectionPanel({ id, children }: { id: string; children: ReactNode }) {
  const ctx = useLesson();
  const hidden = ctx ? ctx.active !== id || (ctx.visible !== null && !ctx.visible.has(id)) : false;
  return (
    <section data-section={id} hidden={hidden} className="print:block">
      {children}
      {ctx && <p className="mt-6 text-sm no-print" style={{ fontFamily: "var(--font-sans)" }}><a href={`/tutor?node=${ctx.nodeId}&section=${id}`} className="text-muted-foreground underline underline-offset-2 hover:text-foreground">Ask a question about this section</a></p>}
    </section>
  );
}

export function Callout({ children }: { children: ReactNode }) {
  return <div className="my-5 rounded-r-lg border-l-[3px] border-info bg-info/[0.07] px-4 py-2.5 [&>p]:my-1">{children}</div>;
}

export function Trap({ title, misconception, children }: { title: string; misconception?: string; children: ReactNode }) {
  return (
    <div className="my-4 rounded-r-lg border-l-[3px] border-warn bg-warn/[0.07] px-4 py-2.5" data-misconception={misconception}>
      <p className="m-0 font-semibold text-warn">{title}</p>
      <div className="[&>p]:my-1">{children}</div>
    </div>
  );
}

export function CheatSheet({ children }: { children: ReactNode }) {
  return <div className="my-3 rounded-xl border bg-card p-4 text-sm [&_ul]:my-0">{children}</div>;
}

export function CheckYourself({ ids }: { ids: string }) {
  const ctx = useLesson();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const list = ids.split(",").map((s) => s.trim()).filter(Boolean);
  return (
    <div className="my-4 rounded-xl border p-4">
      <p className="m-0 text-sm">{list.length} quick questions on this lesson. Answers go to Doubts if you miss them.</p>
      <Button
        className="mt-2"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          const r = await fetch("/api/sessions", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ mode: "check", ids: list, nodeId: undefined, target: list.length }) });
          const { id } = await r.json();
          router.push(`/practice/${id}?back=/topic/${ctx?.nodeId ?? ""}`);
        }}
      >
        Check yourself
      </Button>
    </div>
  );
}

/* ---------------- worked example stepper ---------------- */

export type Step = { line: number; note: string; vars?: Record<string, string>; out?: string; viz?: unknown };

/** `prose` (lang="text", D-029): an English worked example; the lines are sentences, not code. */
export function WorkedExampleStepper({ id, title, lines, steps, output, prose = false }: { id: string; title: string; lines: string[]; steps: Step[]; output?: string; prose?: boolean }) {
  const ctx = useLesson();
  const [i, setI] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const step = i >= 0 ? steps[i] : null;
  const done = ctx?.stepped.has(id) ?? false;
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (i === steps.length - 1) ctx?.markExample(id);
  }, [i, steps.length, ctx, id]);

  useEffect(() => {
    if (!playing) return;
    timer.current = setInterval(() => setI((x) => (x >= steps.length - 1 ? x : x + 1)), 1400);
    return () => { if (timer.current) clearInterval(timer.current); };
  }, [playing, steps.length]);
  useEffect(() => { if (i >= steps.length - 1) setPlaying(false); }, [i, steps.length]);

  const allVars = Array.from(new Set(steps.flatMap((s) => Object.keys(s.vars ?? {}))));
  const outSoFar = steps.slice(0, i + 1).map((s) => s.out).filter(Boolean).join("\n");

  return (
    <div className="not-prose my-5 rounded-xl border bg-card">
      <div className="flex items-center justify-between gap-2 border-b px-4 py-2">
        <p className="m-0 text-sm font-semibold">{title}</p>
        {done && <span className="flex items-center gap-1 text-xs text-ok"><CheckCircle2 className="size-3.5" /> Done</span>}
      </div>
      <div className="grid gap-0 md:grid-cols-[1fr_minmax(12rem,16rem)]">
        <pre className={cn("code-lines m-0 overflow-x-auto bg-code-bg p-3", prose ? "whitespace-pre-wrap font-sans text-sm leading-7" : "font-mono text-[13px] leading-6")}>
          {lines.map((html, n) => (
            <div key={n} className={cn("-mx-3 flex px-3", step?.line === n + 1 && "bg-primary/15")}>
              <span className="mr-3 w-6 shrink-0 select-none text-right text-muted-foreground/60">{n + 1}</span>
              <span dangerouslySetInnerHTML={{ __html: html || " " }} />
            </div>
          ))}
        </pre>
        <div className="border-t p-3 text-sm md:border-t-0 md:border-l">
          <p className="m-0 mb-2 text-xs font-medium text-muted-foreground">{prose ? "Notes" : "Variables"}</p>
          {allVars.length === 0 ? <p className="m-0 text-muted-foreground">—</p> : (
            <table className="m-0 w-full text-xs">
              <tbody>
                {allVars.map((v) => (
                  <tr key={v}>
                    <td className="border-0 py-0.5 pr-2 font-mono text-muted-foreground">{v}</td>
                    <td className="border-0 py-0.5 font-mono">{step?.vars?.[v] ?? ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {outSoFar && (
            <>
              <p className="m-0 mt-3 mb-1 text-xs font-medium text-muted-foreground">{prose ? "Answer so far" : "Output"}</p>
              <pre className="m-0 whitespace-pre-wrap rounded bg-muted p-2 font-mono text-xs">{outSoFar}</pre>
            </>
          )}
        </div>
      </div>
      <div className="border-t px-4 py-2 text-sm" aria-live="polite">
        {step ? <span><span className="mr-2 text-xs tabular-nums text-muted-foreground">Step {i + 1} of {steps.length}, line {step.line}</span>{step.note}</span> : <span className="text-muted-foreground">{prose ? "Press Step to walk through the reasoning one step at a time." : "Press Step to walk through the code one line at a time, or Play to watch it run."}</span>}
      </div>
      <div className="flex flex-wrap items-center gap-1 border-t px-3 py-2">
        <Button size="sm" variant="ghost" aria-label="Step back" disabled={i < 0} onClick={() => setI((x) => Math.max(-1, x - 1))}><SkipBack /></Button>
        <Button size="sm" variant="ghost" aria-label={playing ? "Pause" : "Play"} onClick={() => { if (i >= steps.length - 1) setI(-1); setPlaying((p) => !p); }}>{playing ? <Pause /> : <Play />}</Button>
        <Button size="sm" variant="secondary" aria-label="Step forward" disabled={i >= steps.length - 1} onClick={() => setI((x) => x + 1)}><SkipForward /> Step</Button>
        {output && i === steps.length - 1 && <span className="ml-auto text-xs text-muted-foreground">{prose ? "Answer: " : "Final output: "}{prose ? output : <code>{output}</code>}</span>}
      </div>
    </div>
  );
}
