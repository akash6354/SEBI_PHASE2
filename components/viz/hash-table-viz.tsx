"use client";
import { cn } from "@/lib/utils";
import { useFramePlayer, PlayerControls, VizFrame } from "./player";
import { CellRow, Note } from "./parts";
import { hashFrames, type HashTableVizProps } from "@/lib/viz/from-props";


/** Chaining: one row per bucket with its chain. Open addressing: the slot array with the current key's probe path. */
export function HashTableViz(props: HashTableVizProps) {
  const fs = hashFrames(props);
  const p = useFramePlayer(fs.length);
  const f = fs[p.i];
  return (
    <VizFrame title={props.title} note={<Note op={f.op} note={f.note} />} controls={<PlayerControls p={p} />}>
      {f.chains ? (
        <div className="space-y-1">
          {f.chains.map((c, s) => (
            <div key={s} className="flex items-center gap-1">
              <span className={cn("flex size-8 shrink-0 items-center justify-center rounded border font-mono text-xs", f.at === s ? "bg-primary/20 ring-2 ring-primary" : "border-muted-foreground/40 text-muted-foreground")}>{s}</span>
              {c.length === 0 ? <span className="ml-1 font-mono text-xs text-muted-foreground">∅</span> : c.map((k, i) => (
                <span key={i} className="flex items-center gap-1">
                  <span className="text-muted-foreground">→</span>
                  <span className={cn("rounded border px-2 py-1 font-mono text-sm", f.at === s && (props.at === "tail" ? i === c.length - 1 : i === 0) ? "border-primary bg-primary/15" : "border-muted-foreground/40")}>{k}</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      ) : f.slots ? (
        <>
          <CellRow cells={f.slots} style={(i) => ({ hi: f.at === i, bad: f.at !== i && !!f.probe?.includes(i) })} />
          <p className="mt-2 text-xs text-muted-foreground">Red cells were probed and found occupied; the ringed cell is where the key went.</p>
        </>
      ) : null}
    </VizFrame>
  );
}
