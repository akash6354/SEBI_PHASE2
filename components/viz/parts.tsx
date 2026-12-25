"use client";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { Cell } from "@/lib/viz/frames";

export const show = (v: Cell) => (v === null ? "" : String(v));

/** The caption line under every visualizer: the operation in brand colour, then the explanation. */
export function Note({ op, note }: { op: string; note?: string }) {
  return <><span className="font-mono text-brand">{op}</span>{note ? <> — {note}</> : null}</>;
}

/** Pointer values that cannot be drawn under a cell (−1, n, null) are listed here instead. */
export function PointerLegend({ ptr }: { ptr?: Record<string, number | string | null> }) {
  if (!ptr || !Object.keys(ptr).length) return null;
  return (
    <p className="mb-2 font-mono text-xs text-muted-foreground">
      {Object.entries(ptr).map(([k, v]) => <span key={k} className="mr-3"><span className="text-brand">{k}</span> = {v === null ? "null" : String(v)}</span>)}
    </p>
  );
}

export type CellStyle = { hi?: boolean; done?: boolean; dim?: boolean; ok?: boolean; bad?: boolean };

export function CellBox({ v, s, size = "size-10" }: { v: Cell; s: CellStyle; size?: string }) {
  return (
    <div
      className={cn(
        "flex items-center justify-center rounded border font-mono text-sm transition-colors",
        size,
        s.dim && "opacity-35",
        s.done && "border-ok/60 bg-ok/15",
        s.ok && "border-ok bg-ok/20",
        s.bad && "border-bad bg-bad/20",
        s.hi && "bg-primary/20 ring-2 ring-primary",
        !s.done && !s.ok && !s.bad && !s.hi && "border-muted-foreground/40",
      )}
    >
      {show(v)}
    </div>
  );
}

/** A row of cells with index numbers and the names of the pointers that sit on each index. */
export function CellRow({ cells, style, ptr, label, offset = 0, indices = true }: {
  cells: Cell[]; style: (i: number) => CellStyle; ptr?: Record<string, number>; label?: ReactNode; offset?: number; indices?: boolean;
}) {
  const at = (i: number) => Object.entries(ptr ?? {}).filter(([, v]) => v === i).map(([k]) => k);
  return (
    <div className="flex items-start gap-1">
      {label !== undefined && <span className="mr-1 mt-2.5 w-10 shrink-0 text-right font-mono text-xs text-muted-foreground">{label}</span>}
      {Array.from({ length: offset }, (_, k) => <div key={`o${k}`} className="w-10 shrink-0" />)}
      {cells.map((v, i) => (
        <div key={i} className="flex w-10 shrink-0 flex-col items-center">
          <CellBox v={v} s={style(i)} />
          {indices && <span className="mt-0.5 font-mono text-[10px] text-muted-foreground">{i}</span>}
          {at(i).map((k) => <span key={k} className="font-mono text-[10px] leading-3 text-brand">{k}</span>)}
        </div>
      ))}
    </div>
  );
}
