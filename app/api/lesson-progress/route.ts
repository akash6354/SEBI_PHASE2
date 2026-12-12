import { apiUser } from "@/lib/identity";
import { markLessonProgress } from "@/lib/learner/actions";

export async function POST(req: Request) {
  const user = await apiUser();
  if (!user) return Response.json({ error: "no user" }, { status: 401 });
  const b = (await req.json()) as { nodeId: string; sectionId?: string; exampleId?: string };
  return Response.json({ changes: await markLessonProgress(user, b.nodeId, b) });
}
