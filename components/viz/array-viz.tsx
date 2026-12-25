"use client";
import { useFramePlayer, PlayerControls, VizFrame } from "./player";
import { CellRow, Note, PointerLegend } from "./parts";
import { arrayFrames, type ArrayVizProps } from "@/lib/viz/from-props";


/** An array with index pointers, the live range, highlighted and finished cells, and an optional second row. */
export function ArrayViz(props: ArrayVizProps) {
  const fs = arrayFrames(props);
  const p = useFramePlayer(fs.length);
  const f = fs[p.i];
  const inRange = (i: number) => !f.range || (i >= f.range[0] && i <= f.range[1]);
  return (
    <VizFrame title={props.title} note={<Note op={f.op} note={f.note} />} controls={<PlayerControls p={p} />}>
      <PointerLegend ptr={f.ptr} />
      <div className="space-y-2">
        <CellRow cells={f.arr} ptr={f.ptr} label={f.aux ? "a" : undefined}
          style={(i) => ({ hi: f.hi?.includes(i), done: f.done?.includes(i), dim: !inRange(i) })} />
        {f.aux && <CellRow cells={f.aux.cells} label={f.aux.label} style={(i) => ({ hi: f.aux?.hi?.includes(i) })} />}
      </div>
    </VizFrame>
  );
}
