"use client";
import { useFramePlayer, PlayerControls, VizFrame } from "./player";
import { CellRow, Note, PointerLegend } from "./parts";
import { stringFrames, type StringPointerVizProps } from "@/lib/viz/from-props";


/** A string as cells with pointers and a window; for pattern search the pattern is drawn under the text at its offset. */
export function StringPointerViz(props: StringPointerVizProps) {
  const fs = stringFrames(props);
  const p = useFramePlayer(fs.length, 900);
  const f = fs[p.i];
  const chars = f.s.split("");
  const inRange = (i: number) => !f.range || (i >= f.range[0] && i <= f.range[1]);
  return (
    <VizFrame title={props.title} note={<Note op={f.op} note={f.note} />} controls={<PlayerControls p={p} />}>
      <PointerLegend ptr={f.ptr} />
      <div className="space-y-2">
        <CellRow cells={chars} ptr={f.ptr} label={f.pattern || f.aux ? (f.pattern ? "text" : "pat") : undefined}
          style={(i) => ({ hi: f.hi?.includes(i), ok: f.ok?.includes(i), bad: f.bad?.includes(i), done: !!f.range && inRange(i) && !f.hi?.includes(i), dim: !!f.range && !inRange(i) })} />
        {f.pattern && (
          <CellRow cells={f.pattern.s.split("")} offset={f.pattern.at} label="pat" indices={false}
            style={(j) => ({ hi: f.pattern?.j === j, done: f.pattern?.j !== undefined && j < f.pattern.j })} />
        )}
        {f.aux && <CellRow cells={f.aux.cells} label={f.aux.label} style={(i) => ({ hi: f.aux?.hi?.includes(i) })} />}
      </div>
    </VizFrame>
  );
}
