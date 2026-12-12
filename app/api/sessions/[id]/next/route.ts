import { apiUser } from "@/lib/identity";
import { nextQuestion } from "@/lib/learner/session";

export async function GET(_req: Request, ctx: RouteContext<"/api/sessions/[id]/next">) {
  const user = await apiUser();
  if (!user) return Response.json({ error: "no user" }, { status: 401 });
  const { id } = await ctx.params;
  const { question, state } = await nextQuestion(user, id);
  return Response.json({
    question,
    session: { title: state.title, mode: state.mode, nodeId: state.nodeId ?? null, answered: state.answers.length, correct: state.answers.filter((a) => a.isCorrect).length, target: state.target, finished: state.finished, outcome: state.outcome ?? null, targetSecondsPerQuestion: state.targetSecondsPerQuestion ?? null },
  });
}
