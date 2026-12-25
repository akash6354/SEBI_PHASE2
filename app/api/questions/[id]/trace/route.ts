import { and, eq, isNotNull } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { getSyllabus } from "@/lib/content/syllabus";
import { getLesson } from "@/lib/content/lessons";

/** Where each line-level concept tag is taught (the lesson section that owns the subconcept). */
function lessonsFor(lineTags: Record<string, string>): Record<string, string> {
  const syl = getSyllabus();
  const lessonFor: Record<string, string> = {};
  for (const tag of new Set(Object.values(lineTags))) {
    const owners = syl.leaves.filter((n) => n.subconcepts.includes(tag));
    for (const n of owners) {
      const sec = getLesson(n.id)?.sections.find((s) => s.subconcepts.includes(tag) && s.kind !== "cheat-sheet" && s.kind !== "check");
      if (sec) { lessonFor[tag] = `/topic/${n.id}#${sec.id}`; break; }
      if (!lessonFor[tag]) lessonFor[tag] = `/topic/${n.id}`;
    }
  }
  return lessonFor;
}

/**
 * The recorded execution trace of a question, plus where each line-level concept is taught.
 * Traces are recorded for Python only (D-039). A C++/Java variant without one gets the real trace of the
 * verified Python variant of the same question group (same program, same output), with that program's code.
 */
export async function GET(_req: Request, ctx: RouteContext<"/api/questions/[id]/trace">) {
  const { id } = await ctx.params;
  const q = await db.query.questions.findFirst({ where: eq(schema.questions.id, id) });
  if (!q) return Response.json({ error: "not found" }, { status: 404 });
  if (!q.trace && q.language && q.language !== "python") {
    const py = await db.query.questions.findFirst({
      where: and(
        eq(schema.questions.groupId, q.groupId), eq(schema.questions.language, "python"), isNotNull(schema.questions.trace),
        eq(schema.questions.verified, true), eq(schema.questions.status, "active"),
      ),
    });
    if (py?.trace && py.code) {
      return Response.json({
        steps: py.trace, watchedVars: py.watchedVars, lineTags: py.lineTags,
        lessonFor: lessonsFor({ ...q.lineTags, ...py.lineTags }),
        source: { language: "python", code: py.code },
        ownLineTags: q.lineTags,
      });
    }
  }
  return Response.json({ steps: q.trace ?? null, watchedVars: q.watchedVars, lineTags: q.lineTags, lessonFor: lessonsFor(q.lineTags) });
}
