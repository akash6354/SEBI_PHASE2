import { and, eq } from "drizzle-orm";
import { requireUser } from "@/lib/identity";
import { db, schema } from "@/lib/db";
import { aiAvailable } from "@/lib/ai";
import { SERVABLE } from "@/lib/learner/data";
import { TutorChat } from "./tutor-chat";

export const metadata = { title: "AI tutor" };

export default async function TutorPage({ searchParams }: PageProps<"/tutor">) {
  const user = await requireUser();
  const sp = await searchParams;
  const s = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const questionId = s("question"), nodeId = s("node"), sectionId = s("section");
  const doubtId = s("doubt") ? Number(s("doubt")) : undefined;
  const q = questionId ? await db.query.questions.findFirst({ where: and(eq(schema.questions.id, questionId), SERVABLE) }) : null;
  const d = doubtId ? await db.query.doubts.findFirst({ where: and(eq(schema.doubts.id, doubtId), eq(schema.doubts.userId, user.id)) }) : null;
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-2xl font-semibold">Ask about this</h1>
      {!aiAvailable() ? (
        <p className="rounded-xl border p-4 text-sm text-muted-foreground">The AI tutor needs an AI key: set GROQ_API_KEY (free) or ANTHROPIC_API_KEY in .env.local. Everything else works without it: use the explanation, “why the others are wrong”, trace mode and the lesson.</p>
      ) : (
        <>
          {q && <div className="rounded-xl border p-3 text-sm"><p className="whitespace-pre-wrap">{q.stem}</p>{q.code && <pre className="mt-2 max-h-56 overflow-auto rounded border bg-code-bg p-2 font-mono text-xs">{q.code}</pre>}</div>}
          <TutorChat questionId={questionId} doubtId={doubtId} nodeId={nodeId} sectionId={sectionId} initial={(d?.aiThread as { role: "user" | "assistant"; content: string }[] | undefined) ?? []} />
        </>
      )}
    </div>
  );
}
