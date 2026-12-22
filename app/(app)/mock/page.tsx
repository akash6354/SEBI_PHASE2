import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { requireUser } from "@/lib/identity";
import { db, schema } from "@/lib/db";
import { readExamConfig, paper } from "@/lib/exam-config";
import { projectedScore } from "@/lib/analytics/projection";

export const metadata = { title: "Mocks" };

export default async function MockIndex() {
  const user = await requireUser();
  const cfg = await readExamConfig();
  const p1 = paper(cfg, "paper1")!, p2 = paper(cfg, "paper2")!;
  const mcq = p2.sections.find((s) => s.kind === "mcq");
  const past = await db.select().from(schema.mocks).where(eq(schema.mocks.userId, user.id)).orderBy(desc(schema.mocks.startedAt)).limit(30);
  const proj = await projectedScore(user);
  const today = new Date().getDay();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Mock exams</h1>
      {proj && (
        <div className="rounded-xl border p-4 text-sm">
          <p className="font-semibold">Projected Phase 2 score: {proj.total.toFixed(1)}% <span className={proj.passAll ? "text-ok" : "text-bad"}>({proj.passAll ? "clears all cutoffs" : "below a cutoff"})</span></p>
          <p className="text-muted-foreground">Paper 1 {proj.p1 !== null ? `${proj.p1.toFixed(1)}%` : "—"} (cutoff {p1.sectionalCutoffPercent}%) · Paper 2 {proj.p2 !== null ? `${proj.p2.toFixed(1)}%` : "—"} (cutoff {p2.sectionalCutoffPercent}%) · aggregate cutoff {cfg.phase2.aggregateCutoffPercent}%</p>
        </div>
      )}
      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-xl border p-4">
          <p className="font-semibold">Paper 2 — full mock</p>
          <p className="mb-3 text-sm text-muted-foreground">{mcq?.questions} MCQs · {p2.durationMinutes} min · +{mcq?.marksPerQuestion} / −{mcq?.negativeMarking} · no feedback until you submit. Format from the exam config ({cfg.activeMockFormat}).</p>
          <Link href="/exam/start?kind=paper2" className="inline-flex h-8 items-center rounded-lg bg-primary px-3 text-sm text-primary-foreground">Start Paper 2 mock</Link>
        </div>
        <div className="rounded-xl border p-4">
          <p className="font-semibold">Paper 1 — full mock</p>
          <p className="mb-3 text-sm text-muted-foreground">{p1.sections.map((s) => `${s.title} ${s.marks}`).join(" · ")} · {p1.durationMinutes} min, typed.</p>
          <Link href="/exam/start?kind=paper1" className="inline-flex h-8 items-center rounded-lg bg-primary px-3 text-sm text-primary-foreground">Start Paper 1 mock</Link>
        </div>
        <div className="rounded-xl border p-4">
          <p className="font-semibold">Weekly test {today === cfg.weeklyTest.dayOfWeek && <span className="ml-1 rounded-full bg-primary/15 px-2 text-xs text-primary">due today</span>}</p>
          <p className="mb-3 text-sm text-muted-foreground">{cfg.weeklyTest.questions} mixed questions · {cfg.weeklyTest.durationMinutes} min.</p>
          <Link href="/exam/start?kind=weekly" className="inline-flex h-8 items-center rounded-lg border px-3 text-sm hover:bg-muted">Start weekly test</Link>
        </div>
        <div className="rounded-xl border p-4">
          <p className="font-semibold">Coding mock</p>
          <p className="mb-3 text-sm text-muted-foreground">Backup for a return to the programming-test pattern: problems with hidden tests, Accepted / Wrong Answer / TLE / RE / CE.</p>
          <Link href="/coding" className="text-sm text-primary underline">Open coding mode</Link>
        </div>
      </div>
      <div className="rounded-xl border p-4">
        <p className="mb-2 font-semibold">History</p>
        {past.length === 0 ? <p className="text-sm text-muted-foreground">No mocks yet.</p> : (
          <ul className="divide-y text-sm">{past.map((m) => {
            const s = m.score as { marks?: number; maxMarks?: number; percent?: number; total?: number; max?: number } | null;
            return (
              <li key={m.id} className="flex flex-wrap items-center gap-2 py-2">
                <Link href={!m.submittedAt ? `/exam/${m.id}` : m.kind === "paper1" ? `/mock/paper1?id=${m.id}` : `/mock/${m.id}`} className="font-medium hover:underline">{m.kind === "paper1" ? "Paper 1" : m.kind === "weekly" ? "Weekly test" : "Paper 2"}</Link>
                <span className="text-muted-foreground">{m.startedAt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>
                <span className="ml-auto">{m.submittedAt ? (s?.percent !== undefined ? `${s.marks?.toFixed(2)}/${s.maxMarks} (${s.percent.toFixed(1)}%)` : s?.total !== undefined ? `${s.total}/${s.max}` : "submitted") : "in progress"}</span>
              </li>
            );
          })}</ul>
        )}
      </div>
    </div>
  );
}
