import { and, arrayOverlaps, inArray } from "drizzle-orm";
import { apiUser } from "@/lib/identity";
import { db, schema } from "@/lib/db";
import { getSyllabus } from "@/lib/content/syllabus";
import { MCQ_TYPES } from "@/lib/content/schemas";
import { SERVABLE, settingsOf } from "@/lib/learner/data";
import { serveQuestion, type SessionState } from "@/lib/learner/session";

/** Question pack for offline use (SPEC §14): pre-verified instances for a topic or a whole track. */
export async function GET(req: Request) {
  const user = await apiUser();
  if (!user) return Response.json({ error: "no user" }, { status: 401 });
  const url = new URL(req.url);
  const node = url.searchParams.get("node");
  const track = url.searchParams.get("track");
  const syl = getSyllabus();
  const nodeIds = node ? [node] : syl.leaves.filter((l) => l.track === track).map((l) => l.id);
  if (!nodeIds.length) return Response.json({ error: "unknown topic or track" }, { status: 404 });
  const prefs = settingsOf(user).preferredLanguages as string[];
  const rows = (await db.select().from(schema.questions).where(and(SERVABLE, inArray(schema.questions.type, MCQ_TYPES), arrayOverlaps(schema.questions.nodeIds, nodeIds))))
    .filter((q) => q.language === null || prefs.includes(q.language))
    .slice(0, 600);
  const state: SessionState = { mode: "custom", title: "Offline pack", target: 0, served: [], answers: [], requeue: [], current: null, finished: false };
  const questions = [];
  for (const r of rows) questions.push(await serveQuestion("offline", state, r));
  return Response.json({
    id: node ? `node:${node}` : `track:${track}`,
    label: node ? (syl.byId.get(node)?.title ?? node) : (syl.byId.get(track!)?.title ?? track),
    nodeIds,
    pages: nodeIds.filter((n) => syl.byId.get(n)?.isLeaf).map((n) => `/topic/${n}`),
    questions,
  });
}
