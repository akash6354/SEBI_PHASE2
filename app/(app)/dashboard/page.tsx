import Link from "next/link";
import { requireUser } from "@/lib/identity";
import { settingsOf, openDoubts } from "@/lib/learner/data";
import { recommendedNext, dueReviews, weakTopics, activityByDay, dueCards } from "@/lib/learner/overview";
import { StartSessionButton } from "@/components/start-session-button";
import { StateBadge } from "@/components/state-badge";
import { cn } from "@/lib/utils";
import { readinessFor } from "@/lib/analytics/readiness";
import { todayPlan } from "@/lib/plan/today";
import { TodayPlan } from "@/components/today-plan";
import { ArrowRight } from "lucide-react";

export const metadata = { title: "Today" };

function greeting(timeZone: string) {
  const h = Number(new Intl.DateTimeFormat("en-GB", { timeZone, hour: "numeric", hourCycle: "h23" }).format(new Date()));
  return h < 5 ? "Working late" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

function daysUntil(isoDate: string | null | undefined) {
  if (!isoDate) return null;
  return Math.ceil((new Date(`${isoDate}T00:00:00`).getTime() - Date.now()) / 86_400_000);
}

export default async function Dashboard() {
  const user = await requireUser();
  const settings = settingsOf(user);
  const [next, reviews, weak, doubts, activity, cards, rd] = await Promise.all([
    recommendedNext(user, 5), dueReviews(user), weakTopics(user), openDoubts(user.id), activityByDay(user, 120), dueCards(user), readinessFor(user),
  ]);
  const proj = rd.projection;
  const plan = await todayPlan(user);
  const daysLeft = daysUntil(settings.examDate);
  const weakFirst = weak.find((w) => w.weak);
  const cont = weakFirst ? { href: `/topic/${weakFirst.nodeId}`, kicker: "Fix a weak topic", title: weakFirst.title }
    : reviews[0] ? { href: `/topic/${reviews[0].nodeId}`, kicker: "A review is due", title: reviews[0].title }
    : next[0] ? { href: `/topic/${next[0].id}`, kicker: "Continue learning", title: next[0].title }
    : { href: "/syllabus", kicker: "Choose what to learn", title: "Open the syllabus" };

  const days = Array.from({ length: 84 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (83 - i));
    const key = new Intl.DateTimeFormat("en-CA", { timeZone: settings.timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
    return { key, n: activity.map.get(key) ?? 0 };
  });
  const dueTotal = reviews.length + cards.length;

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_19rem]">
      <div className="min-w-0 space-y-8">
        <header>
          <h1 className="text-3xl">{greeting(settings.timeZone)}, {user.username}.</h1>
          <p className="mt-1 text-muted-foreground">
            {daysLeft !== null ? <>{daysLeft} days until the exam.</> : <><Link href="/settings" className="underline underline-offset-2 hover:text-foreground">Set your exam date</Link>.</>}
            {activity.streak > 0 && <> You have studied {activity.streak} day{activity.streak === 1 ? "" : "s"} in a row.</>}
          </p>
        </header>

        <Link href={cont.href} className="group flex items-center gap-4 rounded-xl bg-primary px-5 py-4 text-primary-foreground shadow-sm transition hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
          <span className="min-w-0 flex-1">
            <span className="block text-sm opacity-80">{cont.kicker}</span>
            <span className="block truncate font-serif text-xl font-semibold">{cont.title}</span>
          </span>
          <ArrowRight className="size-6 shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </Link>

        <TodayPlan date={plan.date} items={plan.items} completed={plan.completed} />

        <section>
          <h2 className="mb-2 font-serif text-xl font-semibold">Learn next</h2>
          <ul className="divide-y rounded-xl border bg-card">
            {next.map((n) => (
              <li key={n.id}>
                <Link href={`/topic/${n.id}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 hover:bg-muted/50">
                  <span className="font-medium">{n.title}</span>
                  <StateBadge state={n.state} />
                  {!n.ready && <span className="text-xs text-muted-foreground">its prerequisites are not finished yet</span>}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="mb-2 font-serif text-xl font-semibold">The last twelve weeks</h2>
          <div className="w-fit rounded-xl border bg-card p-4">
            <div className="grid grid-flow-col grid-rows-7 gap-1">
              {days.map((d) => (
                <div key={d.key} title={`${d.key}: ${d.n} answers`} className={cn("size-3 rounded-sm", d.n === 0 ? "bg-muted" : d.n < 10 ? "bg-primary/30" : d.n < 30 ? "bg-primary/60" : "bg-primary")} />
              ))}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Each square is a day; darker means more questions answered.</p>
          </div>
        </section>
      </div>

      <aside className="space-y-6 lg:pt-2">
        <dl className="divide-y rounded-xl border bg-card">
          <Fact href="/analytics" term="Readiness" value={`${rd.readiness.score} / 100`} note={`${Math.round(rd.readiness.parts.mastery * 100)}% of the weighted syllabus mastered`} />
          <Fact href="/mock" term="Projected Phase 2 score" value={proj ? `${proj.total.toFixed(1)}%` : "Not yet"} bad={!!proj && !proj.passAll}
            note={proj ? `Paper 1 ${proj.p1?.toFixed(0) ?? "?"}%, Paper 2 ${proj.p2?.toFixed(0) ?? "?"}%` : "Take one mock of each paper to see it."} />
        </dl>

        <SideList title="Due for review" count={dueTotal} empty="Nothing is due today.">
          {reviews.slice(0, 4).map((r) => <li key={r.nodeId}><Link className="block truncate hover:underline" href={`/topic/${r.nodeId}`}>{r.title}</Link></li>)}
          {cards.length > 0 && <li><Link className="text-primary hover:underline" href="/revision">Review {cards.length} card{cards.length === 1 ? "" : "s"}</Link></li>}
        </SideList>

        <SideList title="Open doubts" count={doubts.length} empty="No open doubts.">
          <li className="text-muted-foreground">A doubt closes after two correct answers on two different days.</li>
          <li className="flex items-center gap-3 pt-1">
            <StartSessionButton mode="doubts" size="sm" back="/dashboard">Practise doubts</StartSessionButton>
            <Link href="/doubts" className="text-sm text-muted-foreground hover:text-foreground hover:underline">See all</Link>
          </li>
        </SideList>

        <SideList title="Weak topics" count={weak.length} empty="No weak topics.">
          {weak.slice(0, 5).map((w) => (
            <li key={w.nodeId} className="flex items-center gap-2">
              <Link className="min-w-0 flex-1 truncate hover:underline" href={`/topic/${w.nodeId}`}>{w.title}</Link>
              {w.suspect && !w.weak && <span className="text-xs text-warn">suspect</span>}
            </li>
          ))}
        </SideList>
      </aside>
    </div>
  );
}

function Fact({ href, term, value, note, bad }: { href: string; term: string; value: string; note: string; bad?: boolean }) {
  return (
    <Link href={href} className="block px-4 py-3 hover:bg-muted/50">
      <dt className="text-sm text-muted-foreground">{term}</dt>
      <dd className={cn("font-serif text-2xl font-semibold", bad && "text-bad")}>{value}</dd>
      <dd className="text-xs text-muted-foreground">{note}</dd>
    </Link>
  );
}

function SideList({ title, count, empty, children }: { title: string; count: number; empty: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-1.5 flex items-baseline gap-2 text-sm font-semibold">{title}<span className="font-normal text-muted-foreground">{count}</span></h2>
      {count === 0 ? <p className="text-sm text-muted-foreground">{empty}</p> : <ul className="space-y-1.5 text-sm">{children}</ul>}
    </section>
  );
}
