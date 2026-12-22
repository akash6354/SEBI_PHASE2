import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { requireUser } from "@/lib/identity";
import { db, schema } from "@/lib/db";
import { readExamConfig, paper } from "@/lib/exam-config";
import { projectedScore } from "@/lib/analytics/projection";
import { cn } from "@/lib/utils";

export const metadata = { title: "Mocks" };

const KIND_LABEL: Record<string, string> = { paper1: "Paper 1", paper2: "Paper 2", weekly: "Weekly test", coding: "Coding test" };

export default async function MockIndex() {
  const user = await requireUser();
  const cfg = await readExamConfig();
  const p1 = paper(cfg, "paper1")!, p2 = paper(cfg, "paper2")!;
  const mcq = p2.sections.find((s) => s.kind === "mcq");
  const past = await db.select().from(schema.mocks).where(eq(schema.mocks.userId, user.id)).orderBy(desc(schema.mocks.startedAt)).limit(30);
  const proj = await projectedScore(user);
  const weeklyToday = new Date().getDay() === cfg.weeklyTest.dayOfWeek;

  const tests = [
    {
      kind: "paper2", title: "Paper 2 mock", cta: "Start Paper 2", main: true,
      lines: [`${mcq?.questions} questions, ${p2.durationMinutes} minutes`, `+${mcq?.marksPerQuestion} for a right answer, −${mcq?.negativeMarking} for a wrong one`],
    },
    {
      kind: "paper1", title: "Paper 1 mock", cta: "Start Paper 1", main: true,
      lines: [`${p1.sections.map((s) => s.title).join(", ")}`, `${p1.durationMinutes} minutes, typed answers`],
    },
    {
      kind: "weekly", title: "Weekly test", cta: "Start weekly test", main: false, badge: weeklyToday ? "Due today" : undefined,
      lines: [`${cfg.weeklyTest.questions} mixed questions, ${cfg.weeklyTest.durationMinutes} minutes`, "Shorter practice in the same exam screen"],
    },
  ];

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl">Mock tests</h1>
        <p className="mt-1 text-muted-foreground">Each test opens in a full-screen exam window like the real one. Results appear after you submit.</p>
      </header>

      <div className="grid gap-3 md:grid-cols-3">
        {tests.map((t) => (
          <div key={t.kind} className="flex flex-col rounded-lg bg-card p-5">
            <p className="flex items-center gap-2 text-lg font-semibold">
              {t.title}
              {t.badge && <span className="rounded-full bg-primary/15 px-2 py-0.5 text-xs font-medium text-brand">{t.badge}</span>}
            </p>
            <ul className="mt-2 flex-1 space-y-1 text-sm text-muted-foreground">
              {t.lines.map((l) => <li key={l}>{l}</li>)}
            </ul>
            <Link
              href={`/exam/start?kind=${t.kind}`}
              className={cn(
                "mt-4 inline-flex h-9 items-center justify-center rounded-md px-4 text-sm font-medium",
                t.main ? "bg-primary text-primary-foreground hover:brightness-105" : "bg-secondary hover:bg-accent",
              )}
            >
              {t.cta}
            </Link>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-lg bg-card px-5 py-4 text-sm">
        <span className="font-medium">Projected Phase 2 score</span>
        {proj ? (
          <>
            <span className={cn("text-lg font-semibold", proj.passAll ? "text-ok" : "text-bad")}>{proj.total.toFixed(1)}%</span>
            <span className="text-muted-foreground">
              Paper 1 {proj.p1 !== null ? `${proj.p1.toFixed(0)}%` : "not taken"} (needs {p1.sectionalCutoffPercent}%),
              Paper 2 {proj.p2 !== null ? `${proj.p2.toFixed(0)}%` : "not taken"} (needs {p2.sectionalCutoffPercent}%),
              overall needs {cfg.phase2.aggregateCutoffPercent}%
            </span>
          </>
        ) : <span className="text-muted-foreground">Take one Paper 1 and one Paper 2 mock to see it.</span>}
        <Link href="/coding" className="ml-auto text-muted-foreground hover:text-foreground hover:underline">Coding tests</Link>
      </div>

      <section>
        <h2 className="mb-2 text-xl font-semibold">Your tests</h2>
        {past.length === 0 ? (
          <p className="rounded-lg bg-card px-5 py-6 text-sm text-muted-foreground">You have not taken a mock yet. Start with a Paper 2 mock to see where you stand.</p>
        ) : (
          <div className="overflow-x-auto rounded-lg bg-card">
            <table className="w-full min-w-[30rem] text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="px-5 py-2.5 font-normal">Test</th>
                  <th className="px-5 py-2.5 font-normal">Date</th>
                  <th className="px-5 py-2.5 font-normal">Score</th>
                  <th className="px-5 py-2.5" />
                </tr>
              </thead>
              <tbody>
                {past.map((m, k) => {
                  const s = m.score as { marks?: number; maxMarks?: number; percent?: number; total?: number; max?: number; solved?: number } | null;
                  const done = !!m.submittedAt;
                  const href = !done ? (m.kind === "coding" ? `/exam/coding/${m.id}` : `/exam/${m.id}`)
                    : m.kind === "paper1" ? `/mock/paper1?id=${m.id}` : m.kind === "coding" ? `/coding/mock/${m.id}` : `/mock/${m.id}`;
                  const score = !done ? "In progress"
                    : s?.percent !== undefined && s.marks !== undefined ? `${s.marks.toFixed(2)} / ${s.maxMarks} (${s.percent.toFixed(1)}%)`
                    : s?.total !== undefined ? `${s.total} / ${s.max}` : "Submitted";
                  return (
                    <tr key={m.id} className={cn(k % 2 === 1 && "bg-muted/40")}>
                      <td className="px-5 py-2.5 font-medium">{KIND_LABEL[m.kind] ?? m.kind}</td>
                      <td className="px-5 py-2.5 text-muted-foreground">{m.startedAt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</td>
                      <td className={cn("px-5 py-2.5 tabular-nums", !done && "text-brand")}>{score}</td>
                      <td className="px-5 py-2.5 text-right">
                        <Link href={href} className="text-brand hover:underline">{done ? "View result" : "Resume"}</Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
