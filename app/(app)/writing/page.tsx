import Link from "next/link";
import { and, eq, desc, sql as dsql } from "drizzle-orm";
import { requireUser } from "@/lib/identity";
import { db, schema } from "@/lib/db";
import { getEnglish } from "@/lib/writing/content";
import { cn } from "@/lib/utils";

export const metadata = { title: "Writing Lab" };

export default async function WritingIndex({ searchParams }: PageProps<"/writing">) {
  const user = await requireUser();
  const sp = await searchParams;
  const tab = typeof sp.tab === "string" ? sp.tab : "essay";
  const e = getEnglish();
  const done = await db.select({ taskId: schema.writingSubmissions.taskId, best: dsql<number>`max((${schema.writingSubmissions.scores}->>'total')::float)`, n: dsql<number>`count(*)::int` })
    .from(schema.writingSubmissions).where(and(eq(schema.writingSubmissions.userId, user.id), eq(schema.writingSubmissions.isDraft, false))).groupBy(schema.writingSubmissions.taskId);
  const doneMap = new Map(done.map((d) => [d.taskId, d]));
  const recent = await db.select().from(schema.writingSubmissions).where(and(eq(schema.writingSubmissions.userId, user.id), eq(schema.writingSubmissions.isDraft, false))).orderBy(desc(schema.writingSubmissions.createdAt)).limit(8);
  const tabs = [["essay", `Essays (${e.essays.length})`], ["precis", `Précis (${e.precis.length})`], ["comprehension", `Comprehension (${e.comprehension.length})`]] as const;
  const list = tab === "precis" ? e.precis.map((t) => ({ id: t.id, title: t.title, sub: `${t.passage.split(/\s+/).length}-word passage` }))
    : tab === "comprehension" ? e.comprehension.map((t) => ({ id: t.id, title: t.title, sub: `${t.questions.length} questions · ${t.questions.reduce((s, q) => s + q.marks, 0)} marks` }))
    : e.essays.map((t) => ({ id: t.id, title: t.topic, sub: `${t.theme} · ${t.essayType}` }));
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold">Writing Lab</h1>
        <div className="ml-auto flex flex-wrap gap-2 text-sm">
          <Link href="/writing/drills" className="rounded-lg border px-3 py-1.5 hover:bg-muted">Drills ({e.drills.length})</Link>
          <Link href="/writing/errors" className="rounded-lg border px-3 py-1.5 hover:bg-muted">My grammar errors</Link>
          <Link href="/writing/knowledge" className="rounded-lg border px-3 py-1.5 hover:bg-muted">Knowledge bank ({e.knowledge.length})</Link>
          <Link href="/mock/paper1" className="rounded-lg border px-3 py-1.5 hover:bg-muted">Full Paper 1 mock</Link>
        </div>
      </div>
      <div className="flex gap-1">
        {tabs.map(([k, l]) => <Link key={k} href={`/writing?tab=${k}`} className={cn("rounded-full border px-3 py-1 text-sm", tab === k ? "border-primary bg-primary/10" : "text-muted-foreground")}>{l}</Link>)}
      </div>
      <ul className="grid gap-2 md:grid-cols-2">
        {list.map((t) => {
          const d = doneMap.get(t.id);
          return (
            <li key={t.id}>
              <Link href={`/writing/task/${t.id}`} className="block rounded-xl border p-3 hover:bg-muted/50">
                <p className="text-sm font-medium">{t.title}</p>
                <p className="mt-1 text-xs text-muted-foreground">{t.sub}{d ? ` · attempted ${d.n}× · best ${d.best ?? "self-check"}` : ""}</p>
              </Link>
            </li>
          );
        })}
      </ul>
      {recent.length > 0 && (
        <div className="rounded-xl border p-4">
          <p className="mb-2 text-sm font-semibold">Recent submissions</p>
          <ul className="space-y-1 text-sm">{recent.map((r) => {
            const sc = r.scores as { total?: number; max?: number } | null;
            return <li key={r.id}><Link className="hover:underline" href={`/writing/task/${r.taskId}?view=${r.id}`}>{r.taskId} · v{r.version}</Link> <span className="text-muted-foreground">{r.wordCount} words{sc?.total !== undefined ? ` · ${sc.total}/${sc.max}` : ""}{r.wpm ? ` · ${r.wpm} wpm` : ""}</span></li>;
          })}</ul>
        </div>
      )}
    </div>
  );
}
