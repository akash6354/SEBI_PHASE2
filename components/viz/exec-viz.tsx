"use client";
import { cn } from "@/lib/utils";
import { useFramePlayer, PlayerControls, VizFrame } from "./player";
import { changedVars, type ExecFrame } from "@/lib/viz/frames";

type Props = { code: string; frames: ExecFrame[]; title?: string };

function CodePane({ code, line }: { code: string; line: number }) {
  return (
    <pre className="min-w-0 flex-1 overflow-x-auto rounded-lg border bg-code-bg p-2 font-mono text-[12px] leading-5">
      {code.replace(/\n$/, "").split("\n").map((l, i) => (
        <div key={i} className={cn("flex gap-2 rounded px-1", i + 1 === line && "bg-primary/20 ring-1 ring-primary")}>
          <span className="w-5 shrink-0 select-none text-right text-muted-foreground">{i + 1}</span>
          <span className="whitespace-pre">{l || " "}</span>
        </div>
      ))}
    </pre>
  );
}

function caption(f: ExecFrame) {
  if (f.line === 0) return { op: "finished", note: "the program has ended" };
  const top = f.stack[f.stack.length - 1];
  if (f.ret !== undefined) return { op: `${top?.fn ?? "?"} returns ${f.ret}`, note: "its frame is popped off the stack" };
  return { op: `line ${f.line}`, note: `about to run, inside ${top?.fn ?? "main"}` };
}

function Output({ out }: { out?: string }) {
  if (!out) return null;
  return (
    <div>
      <p className="mb-1 text-xs text-muted-foreground">Output so far</p>
      <pre className="whitespace-pre-wrap rounded border bg-muted/40 px-2 py-1 font-mono text-xs">{out}</pre>
    </div>
  );
}

/** One box per active call (most recent on top), each with its own local variables. Frames come from a real run. */
export function CallStackViz({ code, frames, title }: Props) {
  const p = useFramePlayer(frames.length, 900);
  const f = frames[p.i];
  const changed = new Set(changedVars(frames[p.i - 1], f));
  const c = caption(f);
  return (
    <VizFrame title={title} note={<><span className="font-mono text-brand">{c.op}</span> — {c.note}</>} controls={<PlayerControls p={p} label={`depth ${f.stack.length}`} />}>
      <div className="flex flex-wrap items-start gap-4">
        <CodePane code={code} line={f.line} />
        <div className="w-full space-y-3 sm:w-64">
          <div>
            <p className="mb-1 text-xs text-muted-foreground">Call stack (top = running now)</p>
            <div className="flex flex-col-reverse gap-1">
              {f.stack.map((s, k) => {
                const top = k === f.stack.length - 1;
                return (
                  <div key={k} className={cn("rounded border px-2 py-1", top ? "border-primary bg-primary/10" : "border-muted-foreground/40 opacity-70")}>
                    <p className="font-mono text-xs font-semibold">{s.fn}</p>
                    {Object.entries(s.vars).map(([n, v]) => (
                      <p key={n} className={cn("font-mono text-xs", top && changed.has(n) && "text-brand")}>{n} = {v}</p>
                    ))}
                  </div>
                );
              })}
              {f.stack.length === 0 && <p className="text-xs text-muted-foreground">(empty)</p>}
            </div>
          </div>
          <Output out={f.out} />
        </div>
      </div>
    </VizFrame>
  );
}

/** The running function's variables as a table; a value that just changed is highlighted. Frames come from a real run. */
export function VariableTableViz({ code, frames, title }: Props) {
  const p = useFramePlayer(frames.length, 900);
  const f = frames[p.i];
  const top = f.stack[f.stack.length - 1];
  const changed = new Set(changedVars(frames[p.i - 1], f));
  const c = caption(f);
  return (
    <VizFrame title={title} note={<><span className="font-mono text-brand">{c.op}</span> — {c.note}</>} controls={<PlayerControls p={p} />}>
      <div className="flex flex-wrap items-start gap-4">
        <CodePane code={code} line={f.line} />
        <div className="w-full space-y-3 sm:w-56">
          <table className="w-full border-collapse font-mono text-xs">
            <thead><tr><th className="border-b px-2 py-1 text-left font-normal text-muted-foreground">variable</th><th className="border-b px-2 py-1 text-left font-normal text-muted-foreground">value</th></tr></thead>
            <tbody>
              {top && Object.entries(top.vars).map(([n, v]) => (
                <tr key={n} className={cn(changed.has(n) && "bg-primary/15")}>
                  <td className="border-b px-2 py-1">{n}</td>
                  <td className={cn("border-b px-2 py-1", changed.has(n) && "font-semibold text-brand")}>{v}</td>
                </tr>
              ))}
              {(!top || !Object.keys(top.vars).length) && <tr><td colSpan={2} className="px-2 py-1 text-muted-foreground">(no variables yet)</td></tr>}
            </tbody>
          </table>
          <Output out={f.out} />
        </div>
      </div>
    </VizFrame>
  );
}
