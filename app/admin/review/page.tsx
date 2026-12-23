import { requireAdmin } from "@/lib/identity";
import { or, eq, ne, and, desc } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { setQuestionStatusAction } from "../actions";

export const dynamic = "force-dynamic";

/** Review queue: questions that are not being served (unverified, theory awaiting blind passes, hidden, in review). */
export default async function ReviewQueue() {
  await requireAdmin();
  const rows = await db
    .select({ id: schema.questions.id, groupId: schema.questions.groupId, nodeIds: schema.questions.nodeIds, type: schema.questions.type, stem: schema.questions.stem, status: schema.questions.status, verified: schema.questions.verified, log: schema.questions.verificationLog, options: schema.questions.options, language: schema.questions.language })
    .from(schema.questions)
    .where(and(ne(schema.questions.status, "retired"), or(eq(schema.questions.verified, false), ne(schema.questions.status, "active"))))
    .orderBy(desc(schema.questions.status))
    .limit(300);
  const groups = new Map<string, typeof rows>();
  for (const r of rows) groups.set(r.groupId, [...(groups.get(r.groupId) ?? []), r]);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Review queue <span className="text-base font-normal text-muted-foreground">({groups.size} questions not served)</span></h1>
      <p className="text-sm text-muted-foreground">
        Nothing here is shown to learners. Unverified code questions need <code>npm run content:verify</code> to pass; theory questions need two agreeing blind passes
        (<code>npm run content:blind</code>); hidden questions came from issue reports.
      </p>
      <ul className="space-y-2">
        {[...groups.entries()].map(([gid, rs]) => {
          const r = rs[0];
          const log = (Array.isArray(r.log) ? r.log : []) as string[];
          return (
            <li key={gid} className="rounded-xl border p-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs">{gid}</span>
                <span className="rounded-full bg-muted px-2 text-xs">{r.type}</span>
                <span className="text-xs text-muted-foreground">{r.nodeIds.join(", ")} · {rs.map((x) => x.language ?? "any").join("/")}</span>
                <span className={r.verified ? "text-xs text-ok" : "text-xs text-warn"}>{r.verified ? "verified" : "unverified"}</span>
                <span className="rounded-full border px-2 text-xs">{r.status}</span>
                <form action={setQuestionStatusAction} className="ml-auto flex gap-1">
                  <input type="hidden" name="groupId" value={gid} />
                  {r.status !== "active" && <button name="status" value="active" className="rounded border px-2 py-0.5 text-xs hover:bg-muted">Activate</button>}
                  {r.status !== "hidden" && <button name="status" value="hidden" className="rounded border px-2 py-0.5 text-xs hover:bg-muted">Hide</button>}
                </form>
              </div>
              <p className="mt-1 whitespace-pre-wrap">{r.stem}</p>
              <p className="mt-1 text-xs text-muted-foreground">Key: {r.options.find((o) => o.isCorrect)?.text}</p>
              {log.length > 0 && <p className="mt-1 text-xs text-warn">{log.slice(0, 3).join(" · ")}</p>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
