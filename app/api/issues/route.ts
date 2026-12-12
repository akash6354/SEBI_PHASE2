import { apiUser } from "@/lib/identity";
import { reportIssue } from "@/lib/learner/actions";

export async function POST(req: Request) {
  const user = await apiUser();
  const b = (await req.json()) as { questionId: string; kind: string; note?: string };
  await reportIssue(user, b.questionId, b.kind, b.note ?? "");
  return Response.json({ ok: true });
}
