"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";

/** "Fix your own sentence" drills generated from the learner's logged mistakes (SPEC §7.3). */
export function FixOwnSentence({ items }: { items: { id: number; category: string; original: string; corrected: string }[] }) {
  const [i, setI] = useState(0);
  const [text, setText] = useState("");
  const [shown, setShown] = useState(false);
  const it = items[i];
  if (!it) return null;
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim();
  const same = norm(text) === norm(it.corrected);
  return (
    <div className="space-y-3 rounded-xl border p-4">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">Fix your own sentence · {it.category} · {i + 1}/{items.length}</p>
      <p className="rounded-lg bg-muted p-3 text-sm">{it.original}</p>
      <textarea spellCheck={false} value={text} onChange={(e) => { setText(e.target.value); setShown(false); }} rows={2} className="w-full rounded-lg border bg-background p-2 text-sm" placeholder="Rewrite it correctly" />
      <div className="flex gap-2">
        <Button size="sm" onClick={() => setShown(true)}>Check</Button>
        <Button size="sm" variant="outline" onClick={() => { setI((i + 1) % items.length); setText(""); setShown(false); }}>Next</Button>
      </div>
      {shown && <p className="text-sm">{same ? <span className="text-ok">Matches the correction.</span> : <>Suggested: <span className="text-ok">{it.corrected}</span> <span className="text-muted-foreground">(other correct versions are fine)</span></>}</p>}
    </div>
  );
}
