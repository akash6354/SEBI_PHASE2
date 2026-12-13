import { apiUser } from "@/lib/identity";
import { submitPaper2Mock, type MockAnswer } from "@/lib/mocks/paper2";

export async function POST(req: Request, ctx: RouteContext<"/api/mocks/[id]/submit">) {
  const user = await apiUser();
  if (!user) return Response.json({ error: "no user" }, { status: 401 });
  const { id } = await ctx.params;
  const m = await submitPaper2Mock(user, id, (await req.json()) as Record<string, MockAnswer>);
  return Response.json({ ok: true, score: m.score });
}
