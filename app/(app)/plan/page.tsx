import Link from "next/link";
import { requireUser } from "@/lib/identity";
import { yearPlanFor, todayPlan } from "@/lib/plan/today";
import { TodayPlan } from "@/components/today-plan";
import { cn } from "@/lib/utils";

export const metadata = { title: "Plan" };

const LABEL = { learn: "Learn", strengthen: "Strengthen", exam: "Exam mode" } as const;
const WHAT = {
  learn: "Language core first, then DS / Algorithms / OOP / Strings by prerequisites and weightage; English foundations in parallel.",
  strengthen: "Mixed sets, weak topics, drive Doubts toward zero, timed practice.",
  exam: "Full mocks 1–2 times a week, analysis, revision sheets, speed sprints.",
} as const;

export default async function PlanPage() {
  const user = await requireUser();
  const yp = await yearPlanFor(user);
  const t = await todayPlan(user);
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <h1 className="text-2xl font-semibold">Plan</h1>
      {!yp ? <p className="rounded-xl border p-4 text-sm">Set your exam date and daily minutes in <Link href="/settings" className="underline">Settings</Link> to get a year plan.</p> : (
        <div className="space-y-3 rounded-xl border p-4">
          <p className="text-sm"><b>{yp.plan.daysLeft}</b> days to the exam · current phase <b>{LABEL[yp.plan.current]}</b> · <span className={yp.progress.status === "on track" ? "text-ok" : "text-bad"}>{yp.progress.status === "on track" ? "on track" : `behind by ${-yp.progress.diff} topics`}</span> ({yp.progress.complete} complete, {yp.progress.expected} expected by now)</p>
          <div className="flex h-3 overflow-hidden rounded-full">
            {yp.plan.phases.map((p) => <div key={p.phase} className={cn(p.phase === "learn" ? "bg-chart-1" : p.phase === "strengthen" ? "bg-chart-2" : "bg-chart-3", p.phase !== yp.plan.current && "opacity-40")} style={{ width: `${(p.days / yp.plan.totalDays) * 100}%` }} title={`${LABEL[p.phase]}: ${p.from} → ${p.to}`} />)}
          </div>
          <ul className="space-y-2 text-sm">{yp.plan.phases.map((p) => <li key={p.phase}><b>{LABEL[p.phase]}</b> <span className="text-muted-foreground">{p.from} → {p.to} ({p.days} days)</span><br /><span className="text-muted-foreground">{WHAT[p.phase]}</span></li>)}</ul>
          <p className="text-xs text-muted-foreground">Phase split is editable in Settings → plan (default 50 / 25 / 25).</p>
        </div>
      )}
      <TodayPlan date={t.date} items={t.items} completed={t.completed} />
    </div>
  );
}
