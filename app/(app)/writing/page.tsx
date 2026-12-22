import Link from "next/link";
import { and, eq, desc, sql as dsql } from "drizzle-orm";
import { requireUser } from "@/lib/identity";
import { db, schema } from "@/lib/db";
import { getEnglish } from "@/lib/writing/content";
import { cn } from "@/lib/utils";
import { CheckCircle2 } from "lucide-react";

export const metadata = { title: "Writing" };

const PER_PAGE = 30;

export default async function WritingIndex({ searchParams }: PageProps<"/writing">) {
  const user = await requireUser();
  const sp = await searchParams;
  const tab = typeof sp.tab === "string" ? sp.tab : "essay";
  const page = Math.max(1, Number(typeof sp.page === "string" ? sp.page : 1) || 1);
  const e = getEnglish();
  const done = await db.select({ taskId: schema.writingSubmissions.taskId, best: dsql<number>`max((${schema.writingSubmissions.scores}->>'total')::float)`, n: dsql<number>`count(*)::int` })
    .from(schema.writingSubmissions).where(and(eq(schema.writingSubmissions.userId, user.id), eq(schema.writingSubmissions.isDraft, false))).groupBy(schema.writingSubmissions.taskId);
  const doneMap = new Map(done.map((d) => [d.taskId, d]));
  const recent = await db.select().from(schema.writingSubmissions).where(and(eq(schema.writingSubmissions.userId, user.id), eq(schema.writingSubmissions.isDraft, false))).orderBy(desc(schema.writingSubmissions.createdAt)).limit(8);
  const tabs = [["essay", "Essays", e.essays.length], ["precis", "Précis", e.precis.length], ["comprehension", "Comprehension", e.comprehension.length]] as const;
  const list = tab === "precis" ? e.precis.map((t) => ({ id: t.id, title: t.title, sub: `${t.passage.split(/\s+/).length}-word passage` }))
    : tab === "comprehension" ? e.comprehension.map((t) => ({ id: t.id, title: t.title, sub: `${t.questions.length} questions, ${t.questions.reduce((s, q) => s + q.marks, 0)} marks` }))
    : e.essays.map((t) => ({ id: t.id, title: t.topic, sub: `${t.theme}, ${t.essayType}` }));
  const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
  const shown = list.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const next = list.find((t) => !doneMap.has(t.id)) ?? list[0];
  const tabWord = tab === "precis" ? "précis" : tab === "comprehension" ? "comprehension" : "essay";
  const href = (p: number) => `/writing?tab=${tab}${p > 1 ? `&page=${p}` : ""}`;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end gap-3">
        <div>
          <h1 className="text-3xl">Writing</h1>
          <p className="mt-1 text-muted-foreground">Paper 1 practice: type your answer against the clock and get it marked.</p>
        </div>
        <Link href="/exam/start?kind=paper1" className="ml-auto inline-flex h-9 items-center rounded-md bg-secondary px-4 text-sm font-medium hover:bg-accent">Full Paper 1 mock</Link>
      </header>

      <div className="flex flex-wrap gap-2 text-sm">
        <Link href="/writing/drills" className="rounded-full bg-card px-3 py-1.5 hover:bg-muted">Grammar drills <span className="text-muted-foreground">{e.drills.length}</span></Link>
        <Link href="/writing/errors" className="rounded-full bg-card px-3 py-1.5 hover:bg-muted">My grammar errors</Link>
        <Link href="/writing/knowledge" className="rounded-full bg-card px-3 py-1.5 hover:bg-muted">Facts for essays <span className="text-muted-foreground">{e.knowledge.length}</span></Link>
      </div>

      <div className="flex flex-wrap items-center gap-3 border-b">
        <nav className="flex gap-1" aria-label="Task type">
          {tabs.map(([k, l, n]) => (
            <Link key={k} href={`/writing?tab=${k}`} aria-current={tab === k ? "page" : undefined}
              className={cn("-mb-px border-b-2 px-3 py-2 text-sm", tab === k ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>
              {l} <span className="text-muted-foreground">{n}</span>
            </Link>
          ))}
        </nav>
        {next && <Link href={`/writing/task/${next.id}`} className="mb-1.5 ml-auto inline-flex h-8 items-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground hover:brightness-105">Start the next {tabWord}</Link>}
      </div>

      <ul className="divide-y overflow-hidden rounded-lg bg-card">
        {shown.map((t) => {
          const d = doneMap.get(t.id);
          return (
            <li key={t.id}>
              <Link href={`/writing/task/${t.id}`} className="flex items-start gap-3 px-5 py-3 hover:bg-muted/50">
                <span className="mt-0.5 w-4 shrink-0">{d && <CheckCircle2 className="size-4 text-ok" aria-label="Attempted" />}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{t.title}</span>
                  <span className="block text-xs text-muted-foreground">{t.sub}{d ? `. Attempted ${d.n} time${d.n === 1 ? "" : "s"}${d.best !== null && d.best !== undefined ? `, best ${d.best}` : ""}` : ""}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      {pages > 1 && (
        <nav className="flex items-center justify-center gap-3 text-sm" aria-label="Pages">
          {page > 1 ? <Link href={href(page - 1)} className="rounded-md bg-card px-3 py-1.5 hover:bg-muted">Previous</Link> : <span className="px-3 py-1.5 text-muted-foreground/50">Previous</span>}
          <span className="tabular-nums text-muted-foreground">Page {page} of {pages}</span>
          {page < pages ? <Link href={href(page + 1)} className="rounded-md bg-card px-3 py-1.5 hover:bg-muted">Next</Link> : <span className="px-3 py-1.5 text-muted-foreground/50">Next</span>}
        </nav>
      )}

      {recent.length > 0 && (
        <section>
          <h2 className="mb-2 text-xl font-semibold">Recent answers</h2>
          <ul className="divide-y overflow-hidden rounded-lg bg-card text-sm">{recent.map((r) => {
            const sc = r.scores as { total?: number; max?: number } | null;
            return (
              <li key={r.id}>
                <Link className="flex flex-wrap gap-x-3 px-5 py-2.5 hover:bg-muted/50" href={`/writing/task/${r.taskId}?view=${r.id}`}>
                  <span className="font-medium">{r.taskId}</span>
                  <span className="text-muted-foreground">version {r.version}, {r.wordCount} words{sc?.total !== undefined ? `, ${sc.total} of ${sc.max}` : ""}{r.wpm ? `, ${r.wpm} wpm` : ""}</span>
                </Link>
              </li>
            );
          })}</ul>
        </section>
      )}
    </div>
  );
}
