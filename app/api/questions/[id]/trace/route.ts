import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { getSyllabus } from "@/lib/content/syllabus";
import { getLesson } from "@/lib/content/lessons";

/** The recorded execution trace of a question, plus where each line-level concept is taught. */
export async function GET(_req: Request, ctx: RouteContext<"/api/questions/[id]/trace">) {
  const { id } = await ctx.params;
  const q = await db.query.questions.findFirst({ where: eq(schema.questions.id, id) });
  if (!q) return Response.json({ error: "not found" }, { status: 404 });
  const syl = getSyllabus();
  const lessonFor: Record<string, string> = {};
  for (const tag of new Set(Object.values(q.lineTags))) {
    const owners = syl.leaves.filter((n) => n.subconcepts.includes(tag));
    for (const n of owners) {
      const sec = getLesson(n.id)?.sections.find((s) => s.subconcepts.includes(tag) && s.kind !== "cheat-sheet" && s.kind !== "check");
      if (sec) { lessonFor[tag] = `/topic/${n.id}#${sec.id}`; break; }
      if (!lessonFor[tag]) lessonFor[tag] = `/topic/${n.id}`;
    }
  }
  return Response.json({ steps: q.trace ?? null, watchedVars: q.watchedVars, lineTags: q.lineTags, lessonFor });
}
