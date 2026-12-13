import "server-only";
import { and, eq, lt } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { getSyllabus } from "@/lib/content/syllabus";
import { dayKey } from "@/lib/engine/doubts";
import { readExamConfig, paper } from "@/lib/exam-config";
import { allProgress, settingsOf } from "@/lib/learner/data";
import { dueReviews, weakTopics, recommendedNext, dueCards } from "@/lib/learner/overview";
import { dailyPlan, yearPlan, planProgress, type PlanItem } from "./planner";
import type { User } from "@/lib/identity";

export async function yearPlanFor(user: User) {
  const s = settingsOf(user);
  if (!s.examDate) return null;
  const today = new Date();
  const plan = yearPlan({ start: user.createdAt, exam: new Date(`${s.examDate}T00:00:00`), today, split: s.planPhases });
  const syl = getSyllabus();
  const progress = await allProgress(user.id);
  const leaves = syl.leaves.filter((n) => n.tier !== "extended");
  const complete = leaves.filter((l) => progress.get(l.id)?.state === "complete").length;
  return { plan, progress: planProgress(plan, today, leaves.length, complete) };
}

export async function todayPlan(user: User, regenerate = false): Promise<{ date: string; items: PlanItem[]; completed: Record<string, boolean> }> {
  const s = settingsOf(user);
  const date = dayKey(new Date(), s.timeZone);
  if (!regenerate) {
    const row = await db.query.dailyPlans.findFirst({ where: and(eq(schema.dailyPlans.userId, user.id), eq(schema.dailyPlans.date, date)) });
    if (row) return { date, items: row.items as PlanItem[], completed: row.completed };
  }
  const cfg = await readExamConfig();
  const yp = await yearPlanFor(user);
  const syl = getSyllabus();
  const startOfToday = new Date(`${date}T00:00:00`);
  const [reviews, weak, next, cards, doubts, errs] = await Promise.all([
    dueReviews(user), weakTopics(user), recommendedNext(user, 12), dueCards(user),
    db.select({ id: schema.doubts.id }).from(schema.doubts).where(and(eq(schema.doubts.userId, user.id), eq(schema.doubts.status, "open"), lt(schema.doubts.createdAt, startOfToday))),
    db.select({ id: schema.grammarErrors.id }).from(schema.grammarErrors).where(eq(schema.grammarErrors.userId, user.id)).limit(1),
  ]);
  const items = dailyPlan({
    date, minutes: s.dailyMinutes, phase: yp?.plan.current ?? "learn", dayOfWeek: new Date().getDay(), weeklyTestDay: cfg.weeklyTest.dayOfWeek,
    dueReviews: reviews.map((r) => ({ nodeId: r.nodeId, title: r.title })), dueCards: cards.length, doubtsDue: doubts.length,
    weak: weak.filter((w) => w.weak).map((w) => ({ nodeId: w.nodeId, title: w.title })),
    next: next.map((n) => ({ nodeId: n.id, title: n.title, track: syl.trackOf(n.id) })),
    trackWeight: (paper(cfg, "paper2")?.syllabusWeightage ?? {}) as Record<string, number>,
    englishRotation: Math.floor(Date.now() / 86_400_000), grammarErrors: errs.length > 0,
  });
  await db.insert(schema.dailyPlans).values({ userId: user.id, date, items, completed: {} })
    .onConflictDoUpdate({ target: [schema.dailyPlans.userId, schema.dailyPlans.date], set: { items } });
  const row = await db.query.dailyPlans.findFirst({ where: and(eq(schema.dailyPlans.userId, user.id), eq(schema.dailyPlans.date, date)) });
  return { date, items, completed: row?.completed ?? {} };
}

export async function togglePlanItem(user: User, date: string, itemId: string, done: boolean) {
  const row = await db.query.dailyPlans.findFirst({ where: and(eq(schema.dailyPlans.userId, user.id), eq(schema.dailyPlans.date, date)) });
  if (!row) return;
  await db.update(schema.dailyPlans).set({ completed: { ...row.completed, [itemId]: done } }).where(and(eq(schema.dailyPlans.userId, user.id), eq(schema.dailyPlans.date, date)));
}
