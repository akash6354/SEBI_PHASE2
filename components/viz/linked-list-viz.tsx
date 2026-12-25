"use client";
import { useFramePlayer, PlayerControls, VizFrame } from "./player";
import { Note, PointerLegend, show } from "./parts";
import { listFrames, type LinkedListVizProps } from "@/lib/viz/from-props";


const GAP = 84, BW = 56, BH = 30, TOP = 46;

/**
 * Nodes keep a fixed slot (their order in the frame), so a relink shows up as an arrow changing direction rather
 * than nodes moving. Arrows to the next slot are straight; longer or backward links curve above or below.
 */
export function LinkedListViz(props: LinkedListVizProps) {
  const fs = listFrames(props);
  const p = useFramePlayer(fs.length);
  const f = fs[p.i];
  const slot = new Map(f.nodes.map((n, i) => [n.id, i]));
  const X = (i: number) => 12 + i * GAP;
  const W = Math.max(f.nodes.length * GAP + 24, 120), H = TOP + BH + 64;
  const at = (id: string) => Object.entries(f.ptr ?? {}).filter(([, v]) => v === id).map(([k]) => k);
  return (
    <VizFrame title={props.title} note={<Note op={f.op} note={f.note} />} controls={<PlayerControls p={p} />}>
      <PointerLegend ptr={Object.fromEntries(Object.entries(f.ptr ?? {}).map(([k, id]) => [k, id === null ? null : `node ${show(f.nodes.find((n) => n.id === id)?.v ?? id)}`]))} />
      <svg width={W} height={H} role="img" aria-label={`List nodes: ${f.nodes.map((n) => show(n.v)).join(", ")}`} className="block">
        <defs>
          <marker id="ll-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" className="fill-muted-foreground" />
          </marker>
        </defs>
        {f.nodes.map((n, i) => {
          if (n.next === null) {
            // The usual drawing of a null link: a diagonal through the pointer field.
            return <line key={`x${n.id}`} x1={X(i) + BW - 16} y1={TOP + BH - 3} x2={X(i) + BW - 3} y2={TOP + 3} className="stroke-muted-foreground" strokeWidth={1.5} />;
          }
          const j = slot.get(n.next);
          if (j === undefined) return null;
          const x1 = X(i) + BW - 9, y = TOP + BH / 2;
          if (j === i + 1) return <line key={`e${n.id}`} x1={x1} y1={y} x2={X(j) - 2} y2={y} className="stroke-muted-foreground" strokeWidth={1.5} markerEnd="url(#ll-arrow)" />;
          const forward = j > i, x2 = X(j) + BW / 2;
          const yy = forward ? TOP - 2 : TOP + BH + 2, bend = forward ? TOP - 30 : TOP + BH + 30;
          return <path key={`e${n.id}`} d={`M ${x1} ${yy} C ${x1} ${bend}, ${x2} ${bend}, ${x2} ${yy}`} fill="none" className="stroke-muted-foreground" strokeWidth={1.5} markerEnd="url(#ll-arrow)" />;
        })}
        {f.nodes.map((n, i) => {
          const hi = f.hi?.includes(n.id);
          return (
            <g key={n.id}>
              <rect x={X(i)} y={TOP} width={BW} height={BH} rx={5} strokeWidth={hi ? 2.5 : 1.5}
                className={hi ? "fill-primary/20 stroke-primary" : n.id === "d" ? "fill-muted stroke-muted-foreground/50" : "fill-card stroke-muted-foreground/60"} />
              <line x1={X(i) + BW - 18} y1={TOP} x2={X(i) + BW - 18} y2={TOP + BH} className="stroke-muted-foreground/50" />
              <text x={X(i) + (BW - 18) / 2} y={TOP + BH / 2 + 4} textAnchor="middle" className="fill-foreground font-mono text-xs">{show(n.v)}</text>
              {at(n.id).map((k, r) => (
                <text key={k} x={X(i) + BW / 2} y={TOP + BH + 44 + r * 12} textAnchor="middle" className="fill-brand font-mono text-[11px]">{k}</text>
              ))}
            </g>
          );
        })}
      </svg>
    </VizFrame>
  );
}
