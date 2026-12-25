"use client";
import { useFramePlayer, PlayerControls, VizFrame } from "./player";
import { Note } from "./parts";
import { recursionFrames, type RecursionTreeVizProps } from "@/lib/viz/from-props";
import type { RecNode } from "@/lib/viz/frames";


/** Leaves take consecutive x positions in call order; a parent sits above the middle of its children. */
function layout(nodes: RecNode[]) {
  const kids = new Map<number, number[]>();
  for (const n of nodes) if (n.parent !== null) kids.set(n.parent, [...(kids.get(n.parent) ?? []), n.id]);
  const x = new Map<number, number>(), y = new Map<number, number>();
  let next = 0, maxD = 0;
  const walk = (id: number, d: number) => {
    y.set(id, d); maxD = Math.max(maxD, d);
    const c = kids.get(id) ?? [];
    if (!c.length) { x.set(id, next++); return; }
    c.forEach((k) => walk(k, d + 1));
    x.set(id, (x.get(c[0])! + x.get(c[c.length - 1])!) / 2);
  };
  nodes.filter((n) => n.parent === null).forEach((n) => walk(n.id, 0));
  return { x, y, width: Math.max(next, 1), depth: maxD };
}

/** The call tree grows as calls are made; the active call chain is highlighted and returned values appear under each call. */
export function RecursionTreeViz(props: RecursionTreeVizProps) {
  const fs = recursionFrames(props);
  const p = useFramePlayer(fs.length, 900);
  const f = fs[p.i];
  const all = fs[fs.length - 1].nodes;
  const { x, y, width, depth } = layout(all);
  const longest = Math.max(...all.map((n) => n.label.length), 4);
  const GX = Math.max(longest * 7 + 10, 46), GY = 62;
  const W = width * GX + 20, H = (depth + 1) * GY + 20;
  const X = (id: number) => 10 + GX / 2 + x.get(id)! * GX, Y = (id: number) => 22 + y.get(id)! * GY;
  const active = new Set(f.active);
  const calls = f.nodes.filter((n) => !n.memo).length, memoHits = f.nodes.length - calls;
  return (
    <VizFrame title={props.title} note={<Note op={f.op} note={f.note} />} controls={<PlayerControls p={p} label={`${calls} calls${memoHits ? `, ${memoHits} memo hits` : ""}`} />}>
      <svg width={W} height={H} role="img" aria-label={`Recursion tree with ${f.nodes.length} calls`} className="block">
        {f.nodes.filter((n) => n.parent !== null).map((n) => (
          <line key={`e${n.id}`} x1={X(n.parent!)} y1={Y(n.parent!)} x2={X(n.id)} y2={Y(n.id)} className="stroke-muted-foreground/50" strokeWidth={1.5} />
        ))}
        {f.nodes.map((n) => {
          const cur = n.id === f.cur, on = active.has(n.id);
          const w = n.label.length * 7 + 10;
          return (
            <g key={n.id}>
              <rect x={X(n.id) - w / 2} y={Y(n.id) - 12} width={w} height={22} rx={6} strokeWidth={cur ? 2.5 : 1.5} strokeDasharray={n.memo ? "3 2" : undefined}
                className={cur ? "fill-primary/25 stroke-primary" : on ? "fill-primary/10 stroke-primary/60" : n.ret !== undefined ? "fill-ok/10 stroke-ok/60" : "fill-card stroke-muted-foreground/50"} />
              <text x={X(n.id)} y={Y(n.id) + 3} textAnchor="middle" className="fill-foreground font-mono text-[11px]">{n.label}</text>
              {n.ret !== undefined && n.ret !== "" && (
                <text x={X(n.id)} y={Y(n.id) + 24} textAnchor="middle" className="fill-ok font-mono text-[10px]">= {n.ret}</text>
              )}
            </g>
          );
        })}
      </svg>
    </VizFrame>
  );
}
