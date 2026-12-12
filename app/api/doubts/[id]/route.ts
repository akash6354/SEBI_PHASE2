import { apiUser } from "@/lib/identity";
import { updateDoubt } from "@/lib/learner/actions";

export async function PATCH(req: Request, ctx: RouteContext<"/api/doubts/[id]">) {
  const user = await apiUser();
  if (!user) return Response.json({ error: "no user" }, { status: 401 });
  const { id } = await ctx.params;
  await updateDoubt(user, Number(id), await req.json());
  return Response.json({ ok: true });
}
