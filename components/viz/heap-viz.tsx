"use client";
import { useFramePlayer, PlayerControls, VizFrame } from "./player";
import { CellRow, Note } from "./parts";
import { heapFrames, type HeapVizProps } from "@/lib/viz/from-props";


/** The heap as a complete binary tree and as its array. Cells past `size` (heap sort) are final and drawn as done. */
export function HeapViz(props: HeapVizProps) {
  const fs = heapFrames(props);
  const p = useFramePlayer(fs.length);
  const f = fs[p.i];
  const n = f.arr.length, size = f.size ?? n;
  const depth = n ? Math.floor(Math.log2(n)) : 0;
  const W = Math.max(2 ** depth * 44, 120), H = (depth + 1) * 56 + 8;
  const pos = (i: number) => {
    const d = Math.floor(Math.log2(i + 1)), k = i - (2 ** d - 1);
    return { x: ((k + 0.5) * W) / 2 ** d, y: 24 + d * 56 };
  };
  return (
    <VizFrame title={props.title} note={<Note op={f.op} note={f.note} />} controls={<PlayerControls p={p} />}>
      <div className="flex flex-wrap items-start gap-6">
        {n > 0 && (
          <svg width={W} height={H} role="img" aria-label={`Heap: ${f.arr.join(", ")}`} className="block">
            {f.arr.map((_, i) => {
              if (i === 0 || i >= size) return null;
              const a = pos(i), b = pos(Math.floor((i - 1) / 2));
              return <line key={`e${i}`} x1={b.x} y1={b.y} x2={a.x} y2={a.y} className="stroke-border" strokeWidth={2} />;
            })}
            {f.arr.map((v, i) => {
              const { x, y } = pos(i), hi = f.hi?.includes(i), out = i >= size;
              return (
                <g key={i} opacity={out ? 0.35 : 1}>
                  <circle cx={x} cy={y} r={16} strokeWidth={2} className={hi ? "fill-primary/25 stroke-primary" : out ? "fill-ok/20 stroke-ok" : "fill-card stroke-muted-foreground/50"} />
                  <text x={x} y={y + 4} textAnchor="middle" className="fill-foreground font-mono text-xs">{v}</text>
                </g>
              );
            })}
          </svg>
        )}
        <div>
          <p className="mb-1 text-xs text-muted-foreground">Array (children of i at 2i + 1 and 2i + 2)</p>
          <CellRow cells={f.arr} style={(i) => ({ hi: f.hi?.includes(i), done: i >= size })} />
        </div>
      </div>
    </VizFrame>
  );
}
