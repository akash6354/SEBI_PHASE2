"use client";
import { useFramePlayer, PlayerControls, VizFrame } from "./player";
import { CellBox, Note } from "./parts";
import { matrixFrames, type MatrixVizProps } from "@/lib/viz/from-props";
import type { RC, Grid } from "@/lib/viz/frames";


const has = (list: RC[] | undefined, i: number, j: number) => !!list?.some(([a, b]) => a === i && b === j);

function GridView({ g }: { g: Grid }) {
  return (
    <div>
      {g.label && <p className="mb-1 font-mono text-xs text-muted-foreground">{g.label}</p>}
      <div className="grid w-max items-center gap-1" style={{ gridTemplateColumns: `1rem repeat(${g.cells[0]?.length ?? 0}, 2.5rem)` }}>
        <span />
        {g.cells[0]?.map((_, j) => <span key={`c${j}`} className="text-center font-mono text-[10px] text-muted-foreground">{j}</span>)}
        {g.cells.map((row, i) => [
          <span key={`r${i}`} className="font-mono text-[10px] text-muted-foreground">{i}</span>,
          ...row.map((v, j) => <CellBox key={`${i}-${j}`} v={v} s={{ hi: has(g.hi, i, j), done: has(g.done, i, j) && !has(g.hi, i, j) }} />),
        ])}
      </div>
    </div>
  );
}

/** One or more matrices (row and column numbers shown) with highlighted and visited cells. */
export function MatrixViz(props: MatrixVizProps) {
  const fs = matrixFrames(props);
  const p = useFramePlayer(fs.length);
  const f = fs[p.i];
  return (
    <VizFrame title={props.title} note={<Note op={f.op} note={f.note} />} controls={<PlayerControls p={p} />}>
      <div className="flex flex-wrap items-start gap-6">{f.grids.map((g, k) => <GridView key={k} g={g} />)}</div>
    </VizFrame>
  );
}
