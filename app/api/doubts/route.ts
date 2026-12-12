import { and, eq } from "drizzle-orm";
import { apiUser } from "@/lib/identity";
import { db, schema } from "@/lib/db";

/** "Not sure" after answering: the attempt is flagged and the question goes to Doubts (SPEC §6.6). */
export async function POST(req: Request) {
  const user = await apiUser();
  if (!user) return Response.json({ error: "no user" }, { status: 401 });
  const { questionId, attemptClientId } = (await req.json()) as { questionId: string; attemptClientId: string };
  const a = await db.query.attempts.findFirst({ where: and(eq(schema.attempts.userId, user.id), eq(schema.attempts.clientId, attemptClientId)) });
  const q = await db.query.questions.findFirst({ where: eq(schema.questions.id, questionId) });
  if (!a || !q) return Response.json({ error: "not found" }, { status: 404 });
  await db.update(schema.attempts).set({ notSure: true }).where(eq(schema.attempts.id, a.id));
  const open = await db.query.doubts.findFirst({
    where: and(eq(schema.doubts.userId, user.id), eq(schema.doubts.questionId, questionId), eq(schema.doubts.status, "open")),
  });
  if (open) return Response.json({ doubtId: open.id });
  const [d] = await db
    .insert(schema.doubts)
    .values({
      userId: user.id, questionId, nodeId: q.nodeIds[0], attemptClientId, chosenOption: a.chosenOption,
      correctOption: q.options.find((o) => o.isCorrect)?.id, timeMs: a.timeMs, confidence: a.confidence, mode: a.mode,
      kind: "not_sure", misconceptionTag: null, createdAt: a.createdAt,
    })
    .returning({ id: schema.doubts.id });
  return Response.json({ doubtId: d.id });
}
