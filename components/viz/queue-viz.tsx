"use client";
import { useFramePlayer, PlayerControls, VizFrame } from "./player";
import { CellRow, Note } from "./parts";
import { queueFramesFrom, type QueueVizProps } from "@/lib/viz/from-props";


/** A queue in an array: live cells highlighted, front and rear marked, values left behind by dequeues dimmed. */
export function QueueViz(props: QueueVizProps) {
  const fs = queueFramesFrom(props);
  const p = useFramePlayer(fs.length);
  const f = fs[p.i];
  const n = f.arr.length;
  const ptr: Record<string, number> = { front: f.front, rear: f.rear };
  const legend = f.mode === "linear"
    ? `front = ${f.front}, rear = ${f.rear} · size = rear − front + 1 = ${f.rear - f.front + 1}`
    : `front = ${f.front}, rear = ${f.rear} · count = (rear − front + ${n}) % ${n} = ${(f.rear - f.front + n) % n}`;
  return (
    <VizFrame title={props.title} note={<Note op={f.op} note={f.note} />} controls={<PlayerControls p={p} />}>
      <p className="mb-2 font-mono text-xs text-muted-foreground">{legend}</p>
      <CellRow cells={f.arr} ptr={ptr} style={(i) => ({ hi: f.live.includes(i), dim: !f.live.includes(i) && f.arr[i] !== null })} />
      <p className="mt-2 text-xs text-muted-foreground">
        {f.mode === "circular" ? "rear is the next free slot; after the last index comes index 0." : "rear is the last element; dequeued slots are never reused."}
      </p>
    </VizFrame>
  );
}
