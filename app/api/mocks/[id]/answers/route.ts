import { apiUser } from "@/lib/identity";
import { saveMockAnswers, type MockAnswer } from "@/lib/mocks/paper2";

export async function PUT(req: Request, ctx: RouteContext<"/api/mocks/[id]/answers">) {
  const user = await apiUser();
  if (!user) return Response.json({ error: "no user" }, { status: 401 });
  const { id } = await ctx.params;
  await saveMockAnswers(user, id, (await req.json()) as Record<string, MockAnswer>);
  return Response.json({ ok: true });
}
