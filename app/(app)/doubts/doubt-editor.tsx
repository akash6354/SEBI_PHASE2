"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { enqueue } from "@/lib/offline/queue";
import { cn } from "@/lib/utils";

const REASONS = ["concept gap", "trace slip", "language trap", "misread", "careless", "time pressure"];

export function DoubtEditor({ id, reason, notes }: { id: number; reason: string | null; notes: string }) {
  const [r, setR] = useState(reason);
  const [n, setN] = useState(notes);
  const [saved, setSaved] = useState(false);
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1">
        <span className="mr-1 text-xs text-muted-foreground">Why I got it wrong:</span>
        {REASONS.map((x) => (
          <button key={x} onClick={() => { setR(r === x ? null : x); setSaved(false); }} className={cn("rounded-full border px-2 py-0.5 text-xs", r === x && "border-primary bg-primary/15")}>{x}</button>
        ))}
      </div>
      <Textarea value={n} onChange={(e) => { setN(e.target.value); setSaved(false); }} placeholder="My notes" rows={2} />
      <Button size="sm" variant="outline" onClick={async () => { await enqueue("note", { doubtId: id, notes: n, userReason: r }); setSaved(true); }}>{saved ? "Saved" : "Save"}</Button>
    </div>
  );
}
