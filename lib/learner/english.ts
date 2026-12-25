/** Track E evidence for one user and topic: drill answers and scored full tasks (D-040). */
import "server-only";
import { and, arrayContains, asc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { getEnglish } from "@/lib/writing/content";
import type { DrillFact, TaskFact } from "@/lib/engine/english";

/** Full tasks only: drills are also stored in writing_tasks (kind "drill") but are counted from their own table. */
const FULL_TASKS = ["essay", "precis", "comprehension"];

export async function englishFacts(userId: number, nodeId: string) {
  const [drillRows, tasks] = await Promise.all([
    db.select().from(schema.englishDrillAttempts)
      .where(and(eq(schema.englishDrillAttempts.userId, userId), eq(schema.englishDrillAttempts.nodeId, nodeId)))
      .orderBy(asc(schema.englishDrillAttempts.createdAt)),
    db.select({ id: schema.writingTasks.id, kind: schema.writingTasks.kind }).from(schema.writingTasks).where(and(arrayContains(schema.writingTasks.nodeIds, [nodeId]), inArray(schema.writingTasks.kind, FULL_TASKS))),
  ]);
  const taskIds = new Set(tasks.map((t) => t.id));
  const subs = taskIds.size
    ? (await db.select().from(schema.writingSubmissions)
        .where(and(eq(schema.writingSubmissions.userId, userId), eq(schema.writingSubmissions.isDraft, false))))
        .filter((s) => taskIds.has(s.taskId))
    : [];
  const drills: DrillFact[] = drillRows.map((r) => ({ drillId: r.drillId, correct: r.correct, createdAt: r.createdAt }));
  const taskFacts: TaskFact[] = subs.map((s) => {
    const sc = s.scores as { total?: number; max?: number } | null;
    const fraction = sc && typeof sc.total === "number" && typeof sc.max === "number" && sc.max > 0 ? Math.max(0, Math.min(1, sc.total / sc.max)) : null;
    return { taskId: s.taskId, fraction, createdAt: s.createdAt };
  });
  const closedAvailable = getEnglish().drills.filter((d) => d.nodeId === nodeId && d.options?.length).length;
  const taskKinds = [...new Set(tasks.map((t) => t.kind))];
  return { drills, tasks: taskFacts, closedAvailable, tasksAvailable: taskIds.size, taskKinds };
}

/** Records one drill answer (idempotent on clientId). Returns the drill's topic, or null for an unknown drill. */
export async function recordDrill(userId: number, p: { drillId: string; correct: boolean | null; clientId: string }): Promise<string | null> {
  const drill = getEnglish().drills.find((d) => d.id === p.drillId);
  if (!drill) return null;
  // A choice drill is always right or wrong; an open drill never is (it is self-checked).
  const correct = drill.options?.length ? p.correct === true : null;
  await db.insert(schema.englishDrillAttempts)
    .values({ userId, drillId: drill.id, nodeId: drill.nodeId, correct, clientId: p.clientId })
    .onConflictDoNothing();
  return drill.nodeId;
}
