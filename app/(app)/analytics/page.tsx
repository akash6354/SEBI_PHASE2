import { and, asc, eq, isNotNull } from "drizzle-orm";
import { requireUser } from "@/lib/identity";
import { db, schema } from "@/lib/db";
import { getSyllabus, TRACKS } from "@/lib/content/syllabus";
import { TYPE_LABEL, type QuestionType } from "@/lib/content/schemas";
import { attemptFacts, allProgress, openDoubts, settingsOf, stateOf } from "@/lib/learner/data";
import { dueReviews } from "@/lib/learner/overview";
import { accuracyBy, confidenceCalibration, readiness, timeVsPace } from "@/lib/analytics/compute";
import { projectedScore } from "@/lib/analytics/projection";
import { readExamConfig, paper } from "@/lib/exam-config";
import { AccuracyBars, TrendLine } from "@/components/charts";
import { cn } from "@/lib/utils";

export const metadata = { title: "Progress" };

const LANG: Record<string, string> = { c: "C", cpp: "C++", java: "Java", python: "Python", any: "Neutral" };
const DIFF: Record<string, string> = { easy: "Easy", medium: "Medium", hard: "Hard", exam_plus: "Exam+" };

export default async function AnalyticsPage() {
  const user = await requireUser();
  const syl = getSyllabus();
  const settings = settingsOf(user);
  const cfg = await readExamConfig();
  const mcq = paper(cfg, "paper2")?.sections.find((s) => s.kind === "mcq");
  const [facts, progress, doubts, overdue, proj] = await Promise.all([attemptFacts(user.id), allProgress(user.id), openDoubts(user.id), dueReviews(user), projectedScore(user)]);
  const leaves = syl.leaves.filter((n) => n.track !== "eng" && (settings.showExtended || n.tier !== "extended"));
  const trackW = (paper(cfg, "paper2")?.syllabusWeightage ?? {}) as Record<string, number>;
  const accByNode = new Map(accuracyBy(facts, (a) => a.nodeIds).map((x) => [x.key, x.accuracy]));
  const ready = readiness({
    leaves: leaves.map((l) => ({ weight: (trackW[l.track] ?? 0.1) * syl.effectiveWeight(l.id), state: stateOf(progress.get(l.id)), accuracy: accByNode.get(l.id) ?? null })),
    mockRatio: proj ? proj.total / cfg.phase2.aggregateCutoffPercent : null,
    completeTopics: [...progress.values()].filter((p) => p.state === "complete").length,
    overdueReviews: overdue.length,
    openDoubts: doubts.length,
  });
  const pct = (xs: { key: string; accuracy: number; n: number }[], label: (k: string) => string) => xs.map((x) => ({ label: label(x.key), value: x.accuracy * 100, n: x.n }));
  const byTrack = pct(accuracyBy(facts, (a) => syl.trackOf(a.nodeIds[0])), (k) => TRACKS.find((t) => t.id === k)?.title ?? k);
  const byType = pct(accuracyBy(facts, (a) => a.type), (k) => TYPE_LABEL[k as QuestionType] ?? k);
  const byDiff = pct(accuracyBy(facts, (a) => a.difficulty), (k) => DIFF[k] ?? k);
  const byLang = pct(accuracyBy(facts, (a) => a.language ?? "any"), (k) => LANG[k] ?? k);
  const byTopic = accuracyBy(facts, (a) => a.nodeIds[0]).filter((x) => x.n >= 3).sort((a, b) => a.accuracy - b.accuracy).slice(0, 12);
  const conf = confidenceCalibration(facts, mcq?.marksPerQuestion ?? 1, mcq?.negativeMarking ?? 0.25);
  const pace = cfg.speedSprint.targetSecondsPerQuestion;
  const time = timeVsPace(facts, pace, (a) => TYPE_LABEL[a.type] ?? a.type);
  const mis = new Map<string, number>();
  for (const a of facts) if (a.misconceptionTag) mis.set(a.misconceptionTag, (mis.get(a.misconceptionTag) ?? 0) + 1);
  const misconceptions = [...mis.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12);
  const reasons = new Map<string, number>();
  for (const d of await db.select({ r: schema.doubts.userReason }).from(schema.doubts).where(eq(schema.doubts.userId, user.id))) reasons.set(d.r ?? "not tagged", (reasons.get(d.r ?? "not tagged") ?? 0) + 1);
  const mocks = await db.select().from(schema.mocks).where(and(eq(schema.mocks.userId, user.id), isNotNull(schema.mocks.submittedAt))).orderBy(asc(schema.mocks.submittedAt));
  const mockTrend = (kind: string) => mocks.filter((m) => m.kind === kind).map((m) => { const s = m.score as { percent?: number }; return { label: m.submittedAt!.toLocaleDateString("en-IN", { day: "numeric", month: "short" }), value: s.percent ?? NaN }; }).filter((x) => !Number.isNaN(x.value));
  const subs = await db.select().from(schema.writingSubmissions).where(and(eq(schema.writingSubmissions.userId, user.id), eq(schema.writingSubmissions.isDraft, false))).orderBy(asc(schema.writingSubmissions.createdAt));
  const writingTrend = subs.filter((s) => (s.scores as { total?: number } | null)?.total !== undefined).map((s) => { const sc = s.scores as { total: number; max: number }; return { label: s.createdAt.toLocaleDateString("en-IN", { day: "numeric", month: "short" }), value: (sc.total / sc.max) * 100 }; });
  const wpmTrend = subs.filter((s) => s.wpm).map((s) => ({ label: s.createdAt.toLocaleDateString("en-IN", { day: "numeric", month: "short" }), value: s.wpm! }));
  const gErr = await db.select({ c: schema.grammarErrors.category }).from(schema.grammarErrors).where(eq(schema.grammarErrors.userId, user.id));
  const gCounts = new Map<string, number>();
  for (const g of gErr) gCounts.set(g.c, (gCounts.get(g.c) ?? 0) + 1);
  const coverage = TRACKS.filter((t) => t.id !== "ext").map((t) => {
    const ls = syl.leaves.filter((l) => l.track === t.id);
    const c = { complete: 0, weak: 0, learning: 0, not_started: 0 };
    for (const l of ls) c[stateOf(progress.get(l.id))]++;
    return { track: t.title, weight: trackW[t.id], total: ls.length, ...c };
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-3xl">Progress</h1>
        <p className="mt-1 text-muted-foreground">How your accuracy, speed and coverage are moving, and where marks are being lost.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-4">
        <Tile label="Readiness" value={`${ready.score}`} sub={`mastery ${Math.round(ready.parts.mastery * 100)}% · retention ${Math.round(ready.parts.retention * 100)}% · ${doubts.length} open doubts`} />
        <Tile label="Projected Phase 2" value={proj ? `${proj.total.toFixed(1)}%` : "—"} sub={proj ? `P1 ${proj.p1?.toFixed(0) ?? "—"}% · P2 ${proj.p2?.toFixed(0) ?? "—"}% · ${proj.passAll ? "clears cutoffs" : "below a cutoff"}` : "take a mock"} bad={!!proj && !proj.passAll} />
        <Tile label="Answers" value={`${facts.length}`} sub={`${Math.round((facts.filter((a) => a.isCorrect).length / Math.max(1, facts.filter((a) => !a.skipped).length)) * 100)}% correct overall`} />
        <Tile label="Guessing" value={`${conf.rows.find((r) => r.tag === "guess")!.netMarks.toFixed(2)}`} sub={`net marks from guesses (break-even ${Math.round(conf.breakEven * 100)}% accuracy)`} />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Accuracy by track"><AccuracyBars data={byTrack} /></Card>
        <Card title="Accuracy by question type"><AccuracyBars data={byType} /></Card>
        <Card title="Accuracy by difficulty"><AccuracyBars data={byDiff} /></Card>
        <Card title="Accuracy by language"><AccuracyBars data={byLang} /></Card>
      </div>

      <Card title="Confidence calibration and negative marking">
        <table className="w-full text-sm"><thead className="text-xs text-muted-foreground"><tr><th className="text-left">Tag</th><th>Answers</th><th>Real accuracy</th><th>Marks / attempt</th><th>Net marks</th><th className="text-left">Advice</th></tr></thead>
          <tbody>{conf.rows.map((r) => <tr key={r.tag} className="border-t text-center"><td className="py-1 text-left capitalize">{r.tag === "fifty" ? "50-50" : r.tag}</td><td>{r.n}</td><td>{r.n ? `${Math.round(r.accuracy * 100)}%` : "—"}</td><td>{r.n ? r.expectedPerAttempt.toFixed(2) : "—"}</td><td>{r.netMarks.toFixed(2)}</td><td className={cn("text-left", r.recommendation === "skip" && "text-bad", r.recommendation === "attempt" && "text-ok")}>{r.recommendation === "attempt" ? "attempt these" : r.recommendation === "skip" ? "skip these (you lose marks)" : "too few answers"}</td></tr>)}</tbody>
        </table>
        <p className="mt-2 text-xs text-muted-foreground">With +{mcq?.marksPerQuestion ?? 1}/−{mcq?.negativeMarking ?? 0.25}, attempting pays only above {Math.round(conf.breakEven * 100)}% accuracy. Tag answers with S / F / G to fill this table.</p>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Weakest topics (≥3 answers)">
          <ul className="space-y-1 text-sm">{byTopic.length === 0 ? <li className="text-muted-foreground">Not enough answers yet.</li> : byTopic.map((t) => <li key={t.key} className="flex justify-between"><span>{syl.byId.get(t.key)?.title ?? t.key}</span><span className="font-mono">{Math.round(t.accuracy * 100)}% · {t.n}</span></li>)}</ul>
        </Card>
        <Card title={`Time per question vs ${pace}s target`}>
          <ul className="space-y-1 text-sm">{time.length === 0 ? <li className="text-muted-foreground">No timed answers yet.</li> : time.map((t) => <li key={t.key} className="flex justify-between"><span>{t.key}</span><span className={cn("font-mono", t.avgSec > pace && "text-bad")}>{t.avgSec.toFixed(0)}s avg · {Math.round(t.overPace * 100)}% over</span></li>)}</ul>
        </Card>
        <Card title="Mistakes by misconception">
          <ul className="space-y-1 text-sm">{misconceptions.length === 0 ? <li className="text-muted-foreground">None yet.</li> : misconceptions.map(([k, n]) => <li key={k} className="flex justify-between"><span>{syl.misconceptions.get(k)?.title ?? k}</span><span className="font-mono">{n}</span></li>)}</ul>
        </Card>
        <Card title="Mistakes by reason (your tags on doubts)">
          <ul className="space-y-1 text-sm">{reasons.size === 0 ? <li className="text-muted-foreground">No doubts yet.</li> : [...reasons].sort((a, b) => b[1] - a[1]).map(([k, n]) => <li key={k} className="flex justify-between"><span>{k}</span><span className="font-mono">{n}</span></li>)}</ul>
        </Card>
        <Card title="Paper 2 mock scores"><TrendLine data={mockTrend("paper2")} reference={paper(cfg, "paper2")?.sectionalCutoffPercent} /></Card>
        <Card title="Writing scores (% of marks)"><TrendLine data={writingTrend} reference={paper(cfg, "paper1")?.sectionalCutoffPercent} /></Card>
        <Card title="Typing speed (words per minute)"><TrendLine data={wpmTrend} unit="" /></Card>
        <Card title="Grammar errors by category">
          <ul className="space-y-1 text-sm">{gCounts.size === 0 ? <li className="text-muted-foreground">None logged.</li> : [...gCounts].sort((a, b) => b[1] - a[1]).map(([k, n]) => <li key={k} className="flex justify-between"><span>{k}</span><span className="font-mono">{n}</span></li>)}</ul>
        </Card>
      </div>

      <Card title="Syllabus coverage">
        <table className="w-full text-sm"><thead className="text-xs text-muted-foreground"><tr><th className="text-left">Track</th><th>Weight</th><th>Complete</th><th>Weak</th><th>Learning</th><th>Not started</th></tr></thead>
          <tbody>{coverage.map((c) => <tr key={c.track} className="border-t text-center"><td className="py-1 text-left">{c.track}</td><td>{c.weight !== undefined ? `${Math.round(c.weight * 100)}%` : "—"}</td><td className="text-ok">{c.complete}</td><td className="text-bad">{c.weak}</td><td>{c.learning}</td><td className="text-muted-foreground">{c.not_started}/{c.total}</td></tr>)}</tbody>
        </table>
      </Card>
    </div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="rounded-xl border p-4"><h2 className="mb-2 text-sm font-semibold">{title}</h2>{children}</section>;
}
function Tile({ label, value, sub, bad }: { label: string; value: string; sub?: string; bad?: boolean }) {
  return <div className="rounded-xl border p-3"><p className="text-xs text-muted-foreground">{label}</p><p className={cn("text-2xl font-semibold", bad && "text-bad")}>{value}</p>{sub && <p className="text-xs text-muted-foreground">{sub}</p>}</div>;
}
