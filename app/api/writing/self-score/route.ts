import { apiUser } from "@/lib/identity";
import { saveSelfScores } from "@/lib/writing/service";

export async function POST(req: Request) {
  const user = await apiUser();
  if (!user) return Response.json({ error: "no user" }, { status: 401 });
  const b = (await req.json()) as { submissionId: number; scores: Record<string, number> };
  await saveSelfScores(user, b.submissionId, b.scores);
  return Response.json({ ok: true });
}
