import { and, eq } from "drizzle-orm";
import { apiUser } from "@/lib/identity";
import { db, schema } from "@/lib/db";
import { aiAvailable, aiStream } from "@/lib/ai";
import { getSyllabus } from "@/lib/content/syllabus";
import { getLesson } from "@/lib/content/lessons";
import { SERVABLE } from "@/lib/learner/data";

type Msg = { role: "user" | "assistant"; content: string };

/** The AI tutor (SPEC §8.10): grounded in the question / lesson section, streams its reply, saves to the doubt. */
export async function POST(req: Request) {
  const user = await apiUser();
  if (!user) return Response.json({ error: "no user" }, { status: 401 });
  if (!aiAvailable()) return Response.json({ error: "The AI tutor needs an AI key (GROQ_API_KEY or ANTHROPIC_API_KEY)." }, { status: 503 });
  const b = (await req.json()) as { questionId?: string; doubtId?: number; nodeId?: string; sectionId?: string; messages: Msg[] };
  const syl = getSyllabus();
  const parts: string[] = [];
  let nodeId = b.nodeId;
  if (b.questionId) {
    // Only a servable question: a retired one may carry a wrong key, which the tutor would then defend.
    const q = await db.query.questions.findFirst({ where: and(eq(schema.questions.id, b.questionId), SERVABLE) });
    if (q) {
      nodeId = nodeId ?? q.nodeIds[0];
      parts.push(`QUESTION (${q.type}, ${q.difficulty}${q.language ? `, ${q.language}` : ""})\n${q.stem}`);
      if (q.code) parts.push(`CODE\n${q.code}`);
      parts.push(`OPTIONS\n${q.options.map((o) => `- ${o.text}${o.isCorrect ? "   <- correct (verified by execution or two blind passes)" : `   <- wrong: ${o.whyWrong ?? ""}`}`).join("\n")}`);
      parts.push(`EXPLANATION\n${q.explanation}`);
      if (Object.keys(q.lineTags).length) parts.push(`LINE CONCEPTS\n${Object.entries(q.lineTags).map(([l, t]) => `line ${l}: ${t}`).join("\n")}`);
      if (Array.isArray(q.trace) && q.trace.length) parts.push(`RECORDED TRACE (after each line)\n${(q.trace as { line: number; vars: Record<string, string> }[]).slice(0, 60).map((s) => `line ${s.line}: ${JSON.stringify(s.vars)}`).join("\n")}`);
    }
  }
  if (b.doubtId) {
    const d = await db.query.doubts.findFirst({ where: and(eq(schema.doubts.id, b.doubtId), eq(schema.doubts.userId, user.id)) });
    if (d) parts.push(`THE LEARNER ANSWERED: option ${d.chosenOption ?? "I don't know"}${d.misconceptionTag ? ` (misconception: ${syl.misconceptions.get(d.misconceptionTag)?.belief})` : ""}`);
  }
  if (nodeId) {
    const lesson = getLesson(nodeId);
    const node = syl.byId.get(nodeId);
    parts.push(`TOPIC: ${node?.title}\nKey points:\n${node?.keyPoints.map((k) => `- ${k}`).join("\n")}`);
    if (lesson) {
      // Ground in the requested section, or the concept + traps sections.
      const ids = b.sectionId ? [b.sectionId] : lesson.sections.filter((s) => ["concept", "traps", "language-differences"].includes(s.kind)).map((s) => s.id);
      for (const id of ids) {
        const m = lesson.body.match(new RegExp(`<Section[^>]*id="${id}"[^>]*>([\\s\\S]*?)</Section>`));
        if (m) parts.push(`LESSON SECTION ${id}\n${m[1].replace(/<[^>]+>/g, "").trim().slice(0, 4000)}`);
      }
    }
  }
  const system = `You are a patient tutor helping one learner prepare for the SEBI Grade A (IT stream) Phase 2 exam.
Answer only from the material below and standard, well-established computer science; when the material states a verified answer, never contradict it.
Diagnose the learner's mistake precisely (which line, which rule), explain in simple English with a tiny example, and end with one quick check question.
Keep replies short (under 200 words) unless asked for more. Assume 64-bit Linux, gcc, 4-byte int, Java 15, Python 3.12.

${parts.join("\n\n")}`;
  const messages = b.messages.slice(-20);
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      let full = "";
      try {
        for await (const chunk of aiStream({ system, messages })) {
          full += chunk;
          controller.enqueue(encoder.encode(chunk));
        }
      } catch (e) {
        controller.enqueue(encoder.encode(`\n\n(Tutor error: ${e instanceof Error ? e.message : e})`));
      }
      if (b.doubtId && full) {
        await db.update(schema.doubts).set({ aiThread: [...messages, { role: "assistant", content: full }] }).where(and(eq(schema.doubts.id, b.doubtId), eq(schema.doubts.userId, user.id)));
      }
      controller.close();
    },
  });
  return new Response(stream, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
}
