import Link from "next/link";
import { requireUser } from "@/lib/identity";
import { settingsOf, openDoubts } from "@/lib/learner/data";
import { recommendedNext, dueReviews, weakTopics, activityByDay, dueCards } from "@/lib/learner/overview";
import { StartSessionButton } from "@/components/start-session-button";
import { StateBadge } from "@/components/state-badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { readinessFor } from "@/lib/analytics/readiness";
import { todayPlan } from "@/lib/plan/today";
import { TodayPlan } from "@/components/today-plan";
import { Flame, CalendarClock, CircleHelp, AlertTriangle, RotateCcw } from "lucide-react";

export const metadata = { title: "Dashboard" };

export default async function Dashboard() {
  const user = await requireUser();
  const settings = settingsOf(user);
  const [next, reviews, weak, doubts, activity, cards, rd] = await Promise.all([
    recommendedNext(user, 5), dueReviews(user), weakTopics(user), openDoubts(user.id), activityByDay(user, 120), dueCards(user), readinessFor(user),
  ]);
  const proj = rd.projection;
  const plan = await todayPlan(user);
  const examDate = settings.examDate ? new Date(`${settings.examDate}T00:00:00`) : null;
  const daysLeft = examDate ? Math.ceil((examDate.getTime() - Date.now()) / 86_400_000) : null;
  const cont = weak.find((w) => w.weak) ? { href: `/topic/${weak.find((w) => w.weak)!.nodeId}`, label: "Fix a weak topic" }
    : reviews[0] ? { href: `/topic/${reviews[0].nodeId}`, label: "Do a due review" }
    : next[0] ? { href: `/topic/${next[0].id}`, label: `Continue: ${next[0].title}` }
    : { href: "/syllabus", label: "Open the syllabus" };

  const days = Array.from({ length: 84 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (83 - i));
    const key = new Intl.DateTimeFormat("en-CA", { timeZone: settings.timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
    return { key, n: activity.map.get(key) ?? 0 };
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold">Hello, {user.username}</h1>
        <div className="ml-auto flex items-center gap-2 rounded-xl border px-3 py-1.5 text-sm">
          <CalendarClock className="size-4 text-primary" />
          {daysLeft !== null ? <span><b>{daysLeft}</b> days to the exam</span> : <Link href="/settings" className="underline">Set your exam date</Link>}
        </div>
        <div className="flex items-center gap-1 rounded-xl border px-3 py-1.5 text-sm"><Flame className="size-4 text-warn" /><b>{activity.streak}</b> day streak</div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Link href="/analytics" className="rounded-xl border p-3 hover:bg-muted/40">
          <p className="text-xs text-muted-foreground">Readiness</p>
          <p className="text-3xl font-semibold">{rd.readiness.score}<span className="text-base text-muted-foreground">/100</span></p>
          <p className="text-xs text-muted-foreground">syllabus mastery {Math.round(rd.readiness.parts.mastery * 100)}% (weighted) · {doubts.length} open doubts</p>
        </Link>
        <Link href="/mock" className="rounded-xl border p-3 hover:bg-muted/40">
          <p className="text-xs text-muted-foreground">Projected Phase 2 score vs cutoffs</p>
          {proj ? (
            <>
              <p className={cn("text-3xl font-semibold", !proj.passAll && "text-bad")}>{proj.total.toFixed(1)}%</p>
              <p className="text-xs text-muted-foreground">P1 {proj.p1?.toFixed(0) ?? "—"}% (≥{proj.cutoffs.p1}) · P2 {proj.p2?.toFixed(0) ?? "—"}% (≥{proj.cutoffs.p2}) · aggregate ≥{proj.cutoffs.aggregate}%</p>
            </>
          ) : <p className="text-sm text-muted-foreground">Take a Paper 1 and a Paper 2 mock to see this.</p>}
        </Link>
      </div>

      <Link href={cont.href} className={cn(buttonVariants({ size: "lg" }), "h-12 w-full text-base sm:w-auto")}>{cont.label} →</Link>

      <TodayPlan date={plan.date} items={plan.items} completed={plan.completed} />

      <div className="grid gap-4 md:grid-cols-3">
        <Card title="Due reviews" icon={<RotateCcw className="size-4" />} count={reviews.length + cards.length}>
          {reviews.length === 0 && cards.length === 0 ? <Empty>Nothing due.</Empty> : (
            <ul className="space-y-1 text-sm">
              {reviews.slice(0, 5).map((r) => <li key={r.nodeId}><Link className="hover:underline" href={`/topic/${r.nodeId}`}>{r.title}</Link></li>)}
              {cards.length > 0 && <li className="text-muted-foreground">{cards.length} flashcards / doubt cards due — <Link className="underline" href="/revision">review</Link></li>}
            </ul>
          )}
        </Card>
        <Card title="Open doubts" icon={<CircleHelp className="size-4" />} count={doubts.length}>
          {doubts.length === 0 ? <Empty>No open doubts.</Empty> : (
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">Each needs 2 fresh correct answers on 2 different days.</p>
              <StartSessionButton mode="doubts" size="sm" back="/dashboard">Practice my doubts</StartSessionButton>
              <Link href="/doubts" className="ml-2 text-sm underline">See all</Link>
            </div>
          )}
        </Card>
        <Card title="Weak topics" icon={<AlertTriangle className="size-4" />} count={weak.length}>
          {weak.length === 0 ? <Empty>None.</Empty> : (
            <ul className="space-y-1 text-sm">{weak.slice(0, 5).map((w) => <li key={w.nodeId}><Link className="hover:underline" href={`/topic/${w.nodeId}`}>{w.title}</Link> {w.suspect && !w.weak && <span className="text-xs text-warn">suspect</span>}</li>)}</ul>
          )}
        </Card>
      </div>

      <div className="rounded-xl border p-4">
        <p className="mb-2 text-sm font-semibold">Learn next</p>
        <ul className="divide-y">
          {next.map((n) => (
            <li key={n.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
              <Link href={`/topic/${n.id}`} className="font-medium hover:underline">{n.title}</Link>
              <StateBadge state={n.state} />
              {!n.ready && <span className="text-xs text-muted-foreground">prerequisites not done yet (still open)</span>}
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-xl border p-4">
        <p className="mb-2 text-sm font-semibold">Last 12 weeks</p>
        <div className="grid w-fit grid-flow-col grid-rows-7 gap-1">
          {days.map((d) => (
            <div key={d.key} title={`${d.key}: ${d.n} answers`} className={cn("size-3 rounded-sm", d.n === 0 ? "bg-muted" : d.n < 10 ? "bg-primary/30" : d.n < 30 ? "bg-primary/60" : "bg-primary")} />
          ))}
        </div>
      </div>
    </div>
  );
}

function Card({ title, icon, count, children }: { title: string; icon: React.ReactNode; count: number; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border p-4">
      <p className="mb-2 flex items-center gap-2 text-sm font-semibold">{icon}{title}<span className="ml-auto rounded-full bg-muted px-2 text-xs">{count}</span></p>
      {children}
    </div>
  );
}
function Empty({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-muted-foreground">{children}</p>;
}
