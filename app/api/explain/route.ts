import { z } from "zod";
import { apiUser } from "@/lib/identity";
import { aiAvailable, aiJson } from "@/lib/ai";
import { getSyllabus } from "@/lib/content/syllabus";

const Result = z.object({
  covered: z.array(z.string()),
  missing: z.array(z.string()),
  errors: z.array(z.string()),
  score: z.number(),
  feedback: z.string(),
});

/** Explain-back grading against the node's key-points list (SPEC §6.11). */
export async function POST(req: Request) {
  const user = await apiUser();
  if (!user) return Response.json({ error: "no user" }, { status: 401 });
  const { nodeId, text } = (await req.json()) as { nodeId: string; text: string };
  const node = getSyllabus().byId.get(nodeId);
  if (!node) return Response.json({ error: "unknown topic" }, { status: 404 });
  if (!aiAvailable()) return Response.json({ selfCheck: node.keyPoints });
  const r = await aiJson({
    schema: Result,
    effort: "low",
    system: "You check a learner's own-words explanation of a programming concept against a fixed list of key points. A key point is covered only if the explanation states it correctly, in any wording. List factual errors separately. score = covered / total key points, from 0 to 1. Feedback: two sentences, plain English.",
    user: `TOPIC: ${node.title}\nKEY POINTS:\n${node.keyPoints.map((k, i) => `${i + 1}. ${k}`).join("\n")}\n\nEXPLANATION:\n${text}`,
  });
  return Response.json({ ...r, score: Math.max(0, Math.min(1, r.score)) });
}
