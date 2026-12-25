import { and, desc, eq, gte } from "drizzle-orm";
import { SERVABLE } from "@/lib/learner/data";
import { requireUser } from "@/lib/identity";
import { db, schema } from "@/lib/db";
import { getSyllabus } from "@/lib/content/syllabus";
import { PrintButton } from "@/components/print-button";
import { ExplanationText } from "@/components/explanation-text";

export const metadata = { title: "My mistakes this week" };

export default async function MistakesPage() {
  const user = await requireUser();
  const syl = getSyllabus();
  const since = new Date(Date.now() - 7 * 86_400_000);
  const rows = await db.select({ a: schema.attempts, q: schema.questions }).from(schema.attempts)
    .innerJoin(schema.questions, eq(schema.attempts.questionId, schema.questions.id))
    .where(and(eq(schema.attempts.userId, user.id), SERVABLE, eq(schema.attempts.isCorrect, false), gte(schema.attempts.createdAt, since)))
    .orderBy(desc(schema.attempts.createdAt)).limit(100);
  return (
    <div className="space-y-4">
      <div className="flex items-center"><h1 className="text-2xl font-semibold">My mistakes this week ({rows.length})</h1><span className="ml-auto"><PrintButton /></span></div>
      {rows.length === 0 && <p className="text-muted-foreground">No mistakes in the last 7 days.</p>}
      <ol className="space-y-3">
        {rows.map(({ a, q }, i) => {
          const chosen = q.options.find((o) => o.id === a.chosenOption);
          const correct = q.options.find((o) => o.isCorrect);
          const m = chosen?.misconceptionTag ? syl.misconceptions.get(chosen.misconceptionTag) : null;
          return (
            <li key={a.id} className="rounded-xl border p-3 text-sm print:break-inside-avoid">
              <p className="text-xs text-muted-foreground">{i + 1}. {syl.byId.get(q.nodeIds[0])?.title} · {a.createdAt.toLocaleDateString("en-IN")}</p>
              <p className="mt-1 whitespace-pre-wrap">{q.stem}</p>
              {q.code && <pre className="mt-1 max-h-56 overflow-auto rounded border bg-code-bg p-2 font-mono text-xs">{q.code}</pre>}
              <p className="mt-1">You: <span className="font-mono text-bad">{chosen?.text ?? "I don't know"}</span> · Correct: <span className="font-mono text-ok">{correct?.text}</span></p>
              {m && <p className="text-xs">Misconception: <b>{m.title}</b></p>}
              <ExplanationText className="mt-1 text-muted-foreground" text={chosen?.whyWrong ?? q.explanation} />
            </li>
          );
        })}
      </ol>
    </div>
  );
}
