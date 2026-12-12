import { apiUser } from "@/lib/identity";
import { createSession, type CustomFilters } from "@/lib/learner/session";
import type { AttemptMode } from "@/lib/engine/types";

export async function POST(req: Request) {
  const user = await apiUser();
  if (!user) return Response.json({ error: "no user" }, { status: 401 });
  const b = (await req.json()) as { mode: AttemptMode; nodeId?: string; filters?: CustomFilters; ids?: string[]; target?: number };
  const id = await createSession(user, b.mode, b);
  return Response.json({ id });
}
