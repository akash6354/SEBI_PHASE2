"use client";
import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Play, Pause, SkipBack, SkipForward, RotateCcw } from "lucide-react";

/** Frame stepping shared by every visualizer: play, pause, step forward and step back (SPEC §6.3). */
export function useFramePlayer(count: number, intervalMs = 1200) {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => setI((x) => (x >= count - 1 ? x : x + 1)), intervalMs);
    return () => clearInterval(t);
  }, [playing, count, intervalMs]);
  useEffect(() => { if (i >= count - 1) setPlaying(false); }, [i, count]);
  return {
    i, playing, count,
    back: () => setI((x) => Math.max(0, x - 1)),
    forward: () => setI((x) => Math.min(count - 1, x + 1)),
    toggle: () => { if (i >= count - 1) setI(0); setPlaying((p) => !p); },
    reset: () => { setI(0); setPlaying(false); },
    goto: setI,
  };
}

export function PlayerControls({ p, label }: { p: ReturnType<typeof useFramePlayer>; label?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-1">
      <Button size="sm" variant="ghost" aria-label="Restart" onClick={p.reset}><RotateCcw /></Button>
      <Button size="sm" variant="ghost" aria-label="Step back" disabled={p.i === 0} onClick={p.back}><SkipBack /></Button>
      <Button size="sm" variant="ghost" aria-label={p.playing ? "Pause" : "Play"} onClick={p.toggle}>{p.playing ? <Pause /> : <Play />}</Button>
      <Button size="sm" variant="secondary" aria-label="Step forward" disabled={p.i >= p.count - 1} onClick={p.forward}><SkipForward /> Step</Button>
      <span className="ml-2 font-mono text-xs text-muted-foreground">{p.i + 1}/{p.count}</span>
      {label && <span className="ml-auto text-xs text-muted-foreground">{label}</span>}
    </div>
  );
}

export function VizFrame({ title, children, note, controls }: { title?: string; children: ReactNode; note?: ReactNode; controls: ReactNode }) {
  return (
    <figure className="not-prose my-5 rounded-xl border bg-card">
      {title && <figcaption className="border-b px-4 py-2 text-sm font-semibold">{title}</figcaption>}
      <div className="overflow-x-auto p-4">{children}</div>
      {note !== undefined && <div className="min-h-9 border-t px-4 py-2 text-sm" aria-live="polite">{note}</div>}
      <div className="border-t px-3 py-2">{controls}</div>
    </figure>
  );
}
