import { apiUser } from "@/lib/identity";
import { recordDrill } from "@/lib/learner/english";
import { evaluateTopic } from "@/lib/learner/topic";

/** Records a Writing Lab drill answer and re-evaluates its Track E topic (D-040). */
export async function POST(req: Request) {
  const user = await apiUser();
  if (!user) return Response.json({ error: "no user" }, { status: 401 });
  const b = (await req.json()) as { drillId?: unknown; correct?: unknown; clientId?: unknown };
  if (typeof b.drillId !== "string" || typeof b.clientId !== "string" || !b.clientId) return Response.json({ error: "bad request" }, { status: 400 });
  const nodeId = await recordDrill(user.id, { drillId: b.drillId, correct: typeof b.correct === "boolean" ? b.correct : null, clientId: b.clientId });
  if (!nodeId) return Response.json({ error: "unknown drill" }, { status: 404 });
  const changes = await evaluateTopic(user, nodeId);
  return Response.json({ ok: true, nodeId, changes });
}
