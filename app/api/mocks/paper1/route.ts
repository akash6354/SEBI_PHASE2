import { apiUser } from "@/lib/identity";
import { createPaper1Mock, submitPaper1Mock } from "@/lib/mocks/paper1";

export async function POST(req: Request) {
  const user = await apiUser();
  if (!user) return Response.json({ error: "no user" }, { status: 401 });
  const b = (await req.json()) as { action: "create" } | { action: "submit"; id: string; texts: Record<string, string> };
  if (b.action === "create") return Response.json({ id: await createPaper1Mock(user) });
  const m = await submitPaper1Mock(user, b.id, b.texts);
  return Response.json({ ok: true, score: m.score });
}
