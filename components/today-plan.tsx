"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import type { PlanItem } from "@/lib/plan/planner";

export function TodayPlan({ date, items, completed }: { date: string; items: PlanItem[]; completed: Record<string, boolean> }) {
  const router = useRouter();
  const [done, setDone] = useState(completed);
  const total = items.reduce((s, i) => s + i.minutes, 0);
  const toggle = async (id: string, v: boolean) => {
    setDone((d) => ({ ...d, [id]: v }));
    await fetch("/api/plan", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ date, itemId: id, done: v }) });
  };
  const start = async (it: PlanItem) => {
    if (it.href) return router.push(it.href);
    const r = await fetch("/api/sessions", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(it.session) });
    const { id } = await r.json();
    void toggle(it.id, true);
    router.push(`/practice/${id}?back=/dashboard`);
  };
  return (
    <div className="rounded-xl border p-4">
      <div className="mb-2 flex items-center gap-2">
        <p className="text-sm font-semibold">Today&apos;s plan</p>
        <span className="text-xs text-muted-foreground">{Object.values(done).filter(Boolean).length}/{items.length} · ~{total} min</span>
        <Link href="/plan" className="ml-auto text-xs underline">Year plan</Link>
      </div>
      <ul className="divide-y">
        {items.map((it) => (
          <li key={it.id} className="flex items-center gap-2 py-1.5 text-sm">
            <input type="checkbox" aria-label={`Done: ${it.title}`} checked={!!done[it.id]} onChange={(e) => toggle(it.id, e.target.checked)} />
            <button onClick={() => start(it)} className={cn("text-left hover:underline", done[it.id] && "text-muted-foreground line-through")}>{it.title}</button>
            <span className="ml-auto text-xs text-muted-foreground">{it.minutes}m</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
