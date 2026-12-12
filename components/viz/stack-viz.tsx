"use client";
import { cn } from "@/lib/utils";
import { useFramePlayer, PlayerControls, VizFrame } from "./player";

export type StackFrame = { op: string; items: (string | number)[]; array?: (string | number | null)[]; top?: number; note?: string; highlight?: "push" | "pop" };

/** A stack drawn bottom-up, optionally with the backing array and the top index. Driven by trace frames. */
export function StackViz({ frames, capacity, title }: { frames: StackFrame[]; capacity?: number; title?: string }) {
  const p = useFramePlayer(frames.length);
  const f = frames[p.i];
  const prev = p.i > 0 ? frames[p.i - 1] : null;
  const pushed = prev && f.items.length > prev.items.length;
  const cap = capacity ?? Math.max(...frames.map((x) => Math.max(x.items.length, x.array?.length ?? 0)), 1);
  return (
    <VizFrame
      title={title}
      note={<><span className="font-mono text-primary">{f.op}</span>{f.note ? <> — {f.note}</> : null}</>}
      controls={<PlayerControls p={p} />}
    >
      <div className="flex flex-wrap items-end gap-8">
        <div>
          <p className="mb-1 text-xs text-muted-foreground">Stack (top at the top)</p>
          <div className="flex w-24 flex-col-reverse gap-1 border-x-2 border-b-2 border-muted-foreground/40 p-1" style={{ minHeight: `${cap * 2.25 + 0.5}rem` }}>
            {f.items.map((v, k) => (
              <div
                key={k}
                className={cn(
                  "flex h-8 items-center justify-center rounded bg-primary/15 font-mono text-sm transition-all",
                  k === f.items.length - 1 && "ring-2 ring-primary",
                  k === f.items.length - 1 && pushed && "animate-in slide-in-from-top-2",
                )}
              >
                {String(v)}
              </div>
            ))}
          </div>
        </div>
        {f.array && (
          <div>
            <p className="mb-1 text-xs text-muted-foreground">Array a[] and top = <span className="font-mono text-foreground">{f.top}</span></p>
            <div className="flex gap-1">
              {f.array.map((v, k) => (
                <div key={k} className="flex flex-col items-center">
                  <div className={cn(
                    "flex size-10 items-center justify-center rounded border font-mono text-sm",
                    f.top !== undefined && k <= f.top ? "border-primary bg-primary/10" : "text-muted-foreground",
                    f.top === k && "ring-2 ring-primary",
                  )}>
                    {v === null ? "" : String(v)}
                  </div>
                  <span className="mt-0.5 font-mono text-[10px] text-muted-foreground">{k}</span>
                  {f.top === k && <span className="font-mono text-[10px] text-primary">top</span>}
                </div>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Highlighted cells are on the stack; dim values are leftovers a pop did not erase.</p>
          </div>
        )}
      </div>
    </VizFrame>
  );
}
