"use client";
import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { wordCount, liftedPhrases } from "@/lib/writing/checks";
import { displayOptions } from "@/lib/writing/options";
import type { Drill } from "@/lib/writing/content";
import { newClientId } from "@/lib/offline/queue";

/** Sends a drill answer to the server, where it counts towards the drill's Track E topic (D-040). Best effort. */
function recordDrill(drillId: string, correct: boolean | null) {
  void fetch("/api/writing/drill", {
    method: "POST", headers: { "content-type": "application/json" }, keepalive: true,
    body: JSON.stringify({ drillId, correct, clientId: newClientId() }),
  }).catch(() => {});
}

export function DrillRunner({ drills, nodes, node }: { drills: Drill[]; nodes: { id: string; title: string }[]; node: string }) {
  const [i, setI] = useState(0);
  const [score, setScore] = useState({ right: 0, done: 0 });
  const d = drills[i];
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1">
        <Link href="/writing/drills" className={cn("rounded-full border px-2.5 py-0.5 text-xs", !node && "border-primary bg-primary/15")}>All</Link>
        {nodes.map((n) => <Link key={n.id} href={`/writing/drills?node=${n.id}`} className={cn("rounded-full border px-2.5 py-0.5 text-xs", node === n.id && "border-primary bg-primary/15")}>{n.title}</Link>)}
      </div>
      {!d ? <p className="text-muted-foreground">No drills here yet.</p> : (
        <>
          <p className="text-xs text-muted-foreground">Drill {i + 1} of {drills.length} · {score.right}/{score.done} correct</p>
          <DrillCard key={d.id} d={d} onResult={(ok) => setScore((s) => ({ right: s.right + (ok ? 1 : 0), done: s.done + 1 }))} />
          <div className="flex gap-2">
            <Button variant="outline" disabled={i === 0} onClick={() => setI(i - 1)}>Previous</Button>
            <Button disabled={i >= drills.length - 1} onClick={() => setI(i + 1)}>Next drill</Button>
          </div>
        </>
      )}
    </div>
  );
}

/** `record` sends answers to the server; drills built from the learner's own errors are not content drills, so they pass false. */
export function DrillCard({ d, onResult, record = true }: { d: Drill; onResult?: (ok: boolean) => void; record?: boolean }) {
  const [chosen, setChosen] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [checked, setChecked] = useState(false);
  const open = !d.options;
  const reduction = d.text ? 1 - wordCount(text) / Math.max(1, wordCount(d.text)) : 0;
  const lifted = d.text ? liftedPhrases(text, d.text, 4) : [];
  return (
    <div className="space-y-3 rounded-xl border p-4">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{d.kind.replace(/_/g, " ")}{d.category ? ` · ${d.category}` : ""}</p>
      <p className="font-medium">{d.prompt}</p>
      {d.text && <p className="rounded-lg bg-muted p-3 text-sm leading-7">{d.text}</p>}
      {!open ? (
        <div className="grid gap-2">
          {displayOptions(d.id, d.options!).map((o) => (
            <button key={o} disabled={!!chosen} onClick={() => { setChosen(o); onResult?.(o === d.answer); if (record) recordDrill(d.id, o === d.answer); }}
              className={cn("rounded-lg border px-3 py-2 text-left text-sm", !chosen && "hover:border-primary", chosen && o === d.answer && "border-ok bg-ok/10", chosen === o && o !== d.answer && "border-bad bg-bad/10")}>{o}</button>
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          <textarea spellCheck={false} value={text} onChange={(e) => { setText(e.target.value); setChecked(false); }} rows={3} className="w-full rounded-lg border bg-background p-3 text-sm" placeholder="Your version" />
          <Button size="sm" disabled={!text.trim()} onClick={() => { if (!checked && record) recordDrill(d.id, null); setChecked(true); }}>Check</Button>
          {checked && (
            <ul className="text-sm">
              {d.kind === "concision" && <li>Cut by <b className={reduction >= 0.35 ? "text-ok" : "text-warn"}>{Math.round(reduction * 100)}%</b> (aim ≈ 40%).</li>}
              {(d.kind === "paraphrase" || d.kind === "concision") && <li>{lifted.length ? <span className="text-warn">Copied runs: {lifted.map((l) => `“${l}”`).join(", ")}</span> : <span className="text-ok">No copied runs of 4+ words.</span>}</li>}
            </ul>
          )}
        </div>
      )}
      {(chosen || checked) && (
        <div className="rounded-lg border border-info/30 bg-info/5 p-3 text-sm">
          {open ? <p><b>Model answer:</b> {d.answer}</p> : <p><b>{chosen === d.answer ? "Correct." : `Answer: ${d.answer}`}</b></p>}
          <p className="mt-1 text-muted-foreground">{d.explanation}</p>
        </div>
      )}
    </div>
  );
}
