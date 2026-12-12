import { apiUser } from "@/lib/identity";
import { saveDraft } from "@/lib/writing/service";

export async function POST(req: Request) {
  const user = await apiUser();
  if (!user) return Response.json({ error: "no user" }, { status: 401 });
  const b = (await req.json()) as { taskId: string; text: string; clientId?: string };
  await saveDraft(user, b.taskId, b.text, b.clientId);
  return Response.json({ ok: true });
}
