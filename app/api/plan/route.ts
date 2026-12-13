import { apiUser } from "@/lib/identity";
import { togglePlanItem } from "@/lib/plan/today";

export async function POST(req: Request) {
  const user = await apiUser();
  if (!user) return Response.json({ error: "no user" }, { status: 401 });
  const b = (await req.json()) as { date: string; itemId: string; done: boolean };
  await togglePlanItem(user, b.date, b.itemId, b.done);
  return Response.json({ ok: true });
}
