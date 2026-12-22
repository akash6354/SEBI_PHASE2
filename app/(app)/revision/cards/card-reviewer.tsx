"use client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import type { ReviewCardView } from "@/lib/learner/cards";

const GRADES = [["again", "Again", "1"], ["hard", "Hard", "2"], ["good", "Good", "3"], ["easy", "Easy", "4"]] as const;

export function CardReviewer({ cards }: { cards: ReviewCardView[] }) {
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(false);
  const c = cards[i];
  const grade = async (g: string) => {
    if (!c) return;
    await fetch("/api/cards", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ cardType: c.cardType, refId: c.refId, grade: g }) });
    setShown(false);
    setI((x) => x + 1);
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === " " && !shown) { e.preventDefault(); setShown(true); }
      if (shown && ["1", "2", "3", "4"].includes(e.key)) void grade(GRADES[Number(e.key) - 1][0]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  if (!c) return <p className="rounded-lg bg-card p-8 text-center text-muted-foreground">{cards.length ? "All due cards are reviewed. Come back tomorrow." : "No cards are due today."}</p>;
  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">{i + 1}/{cards.length} · {c.topic} · {c.cardType === "doubt" ? "resolved doubt" : c.isNew ? "new" : "review"}</p>
      <div className="min-h-44 space-y-3 rounded-lg bg-card p-6 text-[15px]">
        <p className="whitespace-pre-wrap">{c.front}</p>
        {c.code && <pre className="max-h-64 overflow-auto rounded border bg-code-bg p-2 font-mono text-xs">{c.code}</pre>}
        {shown && <p className="whitespace-pre-wrap border-t pt-3 text-sm">{c.back}</p>}
      </div>
      {!shown ? <Button className="w-full" onClick={() => setShown(true)}>Show answer (space)</Button> : (
        <div className="grid grid-cols-4 gap-2">{GRADES.map(([g, l, k]) => <Button key={g} variant={g === "again" ? "destructive" : "outline"} onClick={() => grade(g)}>{l} <kbd className="text-xs opacity-60">{k}</kbd></Button>)}</div>
      )}
    </div>
  );
}
