"use client";
import { cn } from "@/lib/utils";
import { useFramePlayer, PlayerControls, VizFrame } from "./player";
import { Note, show } from "./parts";
import { dpFrames, type DPTableVizProps } from "@/lib/viz/from-props";


/** A DP table filled cell by cell: the current cell is ringed and the cells it was computed from are tinted blue (info). */
export function DPTableViz(props: DPTableVizProps) {
  const fs = dpFrames(props);
  const p = useFramePlayer(fs.length, 800);
  const f = fs[p.i];
  const isCur = (i: number, j: number) => !!f.cur && f.cur[0] === i && f.cur[1] === j;
  const isDep = (i: number, j: number) => !!f.deps?.some(([a, b]) => a === i && b === j);
  return (
    <VizFrame title={props.title} note={<Note op={f.op} note={f.note} />} controls={<PlayerControls p={p} />}>
      <div className="grid w-max items-center gap-0.5 font-mono text-xs" style={{ gridTemplateColumns: `auto repeat(${f.cols.length}, 2rem)` }}>
        <span />
        {f.cols.map((c, j) => <span key={`c${j}`} className="pb-1 text-center text-muted-foreground">{c}</span>)}
        {f.cells.map((row, i) => [
          <span key={`r${i}`} className="whitespace-nowrap pr-2 text-right text-muted-foreground">{f.rows[i]}</span>,
          ...row.map((v, j) => (
            <span key={`${i}-${j}`} className={cn(
              "flex h-8 items-center justify-center rounded border",
              isCur(i, j) ? "bg-primary/25 ring-2 ring-primary" : isDep(i, j) ? "border-info bg-info/20" : v === null ? "border-dashed border-muted-foreground/30" : "border-muted-foreground/40",
            )}>{show(v)}</span>
          )),
        ])}
      </div>
    </VizFrame>
  );
}
