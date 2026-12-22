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
  const doneN = Object.values(done).filter(Boolean).length;
  return (
    <section>
      <div className="mb-2 flex flex-wrap items-baseline gap-x-3">
        <h2 className="font-serif text-xl font-semibold">Today&apos;s plan</h2>
        <span className="order-3 w-full text-sm text-muted-foreground sm:order-none sm:w-auto">{doneN} of {items.length} done, about {total} minutes</span>
        <Link href="/plan" className="ml-auto text-sm text-muted-foreground underline-offset-2 hover:text-foreground hover:underline">Year plan</Link>
      </div>
      <ul className="divide-y rounded-xl border bg-card">
        {items.map((it) => (
          <li key={it.id} className="flex items-center gap-3 px-4 py-2.5">
            <input type="checkbox" className="size-4 shrink-0 accent-[var(--primary)]" aria-label={`Done: ${it.title}`} checked={!!done[it.id]} onChange={(e) => toggle(it.id, e.target.checked)} />
            <button onClick={() => start(it)} className={cn("min-w-0 flex-1 truncate text-left hover:underline", done[it.id] && "text-muted-foreground line-through")}>{it.title}</button>
            <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{it.minutes} min</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
