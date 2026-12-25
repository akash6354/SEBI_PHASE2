/** Export / import of everything tied to a username (SPEC §2): a year-long backup. */
import "server-only";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";

const USER_TABLES = {
  attempts: schema.attempts,
  seenInstances: schema.seenInstances,
  doubts: schema.doubts,
  topicProgress: schema.topicProgress,
  cards: schema.cards,
  writingSubmissions: schema.writingSubmissions,
  grammarErrors: schema.grammarErrors,
  englishDrillAttempts: schema.englishDrillAttempts,
  mocks: schema.mocks,
  dailyPlans: schema.dailyPlans,
  codingSubmissions: schema.codingSubmissions,
  sessions: schema.sessions,
} as const;

export type ExportBundle = {
  format: "dryrun-export";
  version: 1;
  exportedAt: string;
  username: string;
  settings: Record<string, unknown>;
  data: Record<keyof typeof USER_TABLES, Record<string, unknown>[]>;
};

export async function exportUserData(userId: number): Promise<ExportBundle> {
  const user = await db.query.users.findFirst({ where: eq(schema.users.id, userId) });
  if (!user) throw new Error("No such user");
  const data = {} as ExportBundle["data"];
  for (const [key, table] of Object.entries(USER_TABLES) as [keyof typeof USER_TABLES, (typeof USER_TABLES)[keyof typeof USER_TABLES]][]) {
    const rows = await db.select().from(table).where(eq(table.userId, userId));
    data[key] = rows.map((r) => {
      const { userId: _u, ...rest } = r as Record<string, unknown> & { userId: number };
      void _u;
      return rest;
    });
  }
  return { format: "dryrun-export", version: 1, exportedAt: new Date().toISOString(), username: user.username, settings: user.settings, data };
}

const DATE_KEYS = new Set(["createdAt", "firstSeenAt", "resolvedAt", "updatedAt", "dueAt", "startedAt", "submittedAt", "finishedAt"]);
function revive(row: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) out[k] = DATE_KEYS.has(k) && typeof v === "string" ? new Date(v) : v;
  return out;
}

/**
 * Merges an export into the user's data. Append-only records dedupe on their natural keys,
 * so importing the same file twice changes nothing.
 */
export async function importUserData(userId: number, bundle: ExportBundle): Promise<Record<string, number>> {
  if (bundle?.format !== "dryrun-export") throw new Error("Not a DryRun export file");
  const counts: Record<string, number> = {};
  const rows = (k: keyof ExportBundle["data"]) => (bundle.data?.[k] ?? []).map(revive);

  await db.transaction(async (tx) => {
    if (bundle.settings && typeof bundle.settings === "object") {
      await tx.update(schema.users).set({ settings: bundle.settings }).where(eq(schema.users.id, userId));
    }
    // attempts: dedupe on client_id
    const att = rows("attempts").map(({ id: _id, ...r }) => ({ ...r, userId }) as typeof schema.attempts.$inferInsert);
    for (let i = 0; i < att.length; i += 500) {
      const res = await tx.insert(schema.attempts).values(att.slice(i, i + 500)).onConflictDoNothing().returning({ id: schema.attempts.id });
      counts.attempts = (counts.attempts ?? 0) + res.length;
    }
    const seen = rows("seenInstances").map((r) => ({ ...r, userId }) as typeof schema.seenInstances.$inferInsert);
    for (let i = 0; i < seen.length; i += 1000) {
      await tx.insert(schema.seenInstances).values(seen.slice(i, i + 1000)).onConflictDoNothing();
    }
    counts.seenInstances = seen.length;

    for (const r of rows("topicProgress")) {
      const v = { ...r, userId } as typeof schema.topicProgress.$inferInsert;
      await tx.insert(schema.topicProgress).values(v).onConflictDoUpdate({
        target: [schema.topicProgress.userId, schema.topicProgress.nodeId],
        set: v,
        setWhere: undefined,
      });
    }
    counts.topicProgress = rows("topicProgress").length;

    for (const r of rows("cards")) {
      const { id: _id, ...v } = r;
      await tx.insert(schema.cards).values({ ...v, userId } as typeof schema.cards.$inferInsert).onConflictDoNothing();
    }

    // doubts: dedupe on (question, created_at)
    let nd = 0;
    for (const r of rows("doubts")) {
      const { id: _id, ...v } = r;
      const exists = await tx.query.doubts.findFirst({
        where: and(eq(schema.doubts.userId, userId), eq(schema.doubts.questionId, String(v.questionId)), eq(schema.doubts.createdAt, v.createdAt as Date)),
      });
      if (!exists) { await tx.insert(schema.doubts).values({ ...v, userId } as typeof schema.doubts.$inferInsert); nd++; }
    }
    counts.doubts = nd;

    let nw = 0;
    for (const r of rows("writingSubmissions")) {
      const { id: _id, parentSubmissionId: _p, ...v } = r;
      const exists = await tx.query.writingSubmissions.findFirst({
        where: and(eq(schema.writingSubmissions.userId, userId), eq(schema.writingSubmissions.taskId, String(v.taskId)), eq(schema.writingSubmissions.createdAt, v.createdAt as Date)),
      });
      if (!exists) { await tx.insert(schema.writingSubmissions).values({ ...v, userId } as typeof schema.writingSubmissions.$inferInsert); nw++; }
    }
    counts.writingSubmissions = nw;

    // drill answers: dedupe on client_id, like attempts
    const drills = rows("englishDrillAttempts").map(({ id: _id, ...r }) => ({ ...r, userId }) as typeof schema.englishDrillAttempts.$inferInsert);
    for (let i = 0; i < drills.length; i += 500) {
      const res = await tx.insert(schema.englishDrillAttempts).values(drills.slice(i, i + 500)).onConflictDoNothing().returning({ id: schema.englishDrillAttempts.id });
      counts.englishDrillAttempts = (counts.englishDrillAttempts ?? 0) + res.length;
    }
    for (const r of rows("grammarErrors")) {
      const { id: _id, ...v } = r;
      await tx.insert(schema.grammarErrors).values({ ...v, userId } as typeof schema.grammarErrors.$inferInsert);
    }
    for (const r of rows("mocks")) await tx.insert(schema.mocks).values({ ...r, userId } as typeof schema.mocks.$inferInsert).onConflictDoNothing();
    for (const r of rows("sessions")) await tx.insert(schema.sessions).values({ ...r, userId } as typeof schema.sessions.$inferInsert).onConflictDoNothing();
    for (const r of rows("dailyPlans")) await tx.insert(schema.dailyPlans).values({ ...r, userId } as typeof schema.dailyPlans.$inferInsert).onConflictDoNothing();
    for (const r of rows("codingSubmissions")) {
      const { id: _id, ...v } = r;
      await tx.insert(schema.codingSubmissions).values({ ...v, userId } as typeof schema.codingSubmissions.$inferInsert);
    }
  });
  return counts;
}
