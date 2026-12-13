import { apiUser } from "@/lib/identity";
import { createPaper2Mock } from "@/lib/mocks/paper2";

export async function POST(req: Request) {
  const user = await apiUser();
  if (!user) return Response.json({ error: "no user" }, { status: 401 });
  const { kind } = (await req.json()) as { kind: "paper2" | "weekly" };
  return Response.json({ id: await createPaper2Mock(user, kind === "weekly" ? "weekly" : "paper2") });
}
