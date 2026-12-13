import { apiUser } from "@/lib/identity";
import { gradeCard } from "@/lib/learner/cards";
import type { GradeName } from "@/lib/engine/fsrs";

export async function POST(req: Request) {
  const user = await apiUser();
  if (!user) return Response.json({ error: "no user" }, { status: 401 });
  const b = (await req.json()) as { cardType: "flashcard" | "doubt"; refId: string; grade: GradeName };
  const due = await gradeCard(user, b.cardType, b.refId, b.grade);
  return Response.json({ dueAt: due });
}
