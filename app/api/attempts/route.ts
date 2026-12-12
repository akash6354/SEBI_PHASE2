import { apiUser } from "@/lib/identity";
import { submitAttempt } from "@/lib/learner/actions";
import type { AttemptInput } from "@/lib/learner/record";

export async function POST(req: Request) {
  const user = await apiUser();
  if (!user) return Response.json({ error: "no user" }, { status: 401 });
  const input = (await req.json()) as AttemptInput;
  if (!input.clientId || !input.questionId) return Response.json({ error: "clientId and questionId are required" }, { status: 400 });
  return Response.json(await submitAttempt(user, input));
}
