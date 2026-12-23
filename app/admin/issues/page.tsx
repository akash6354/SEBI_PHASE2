import { requireAdmin } from "@/lib/identity";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { resolveIssueAction } from "../actions";

export const dynamic = "force-dynamic";

export default async function Issues() {
  await requireAdmin();
  const rows = await db
    .select({ i: schema.issueReports, q: { stem: schema.questions.stem, code: schema.questions.code, options: schema.questions.options, explanation: schema.questions.explanation, groupId: schema.questions.groupId } })
    .from(schema.issueReports)
    .innerJoin(schema.questions, eq(schema.issueReports.questionId, schema.questions.id))
    .orderBy(desc(schema.issueReports.createdAt))
    .limit(200);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Issue reports</h1>
      <p className="text-sm text-muted-foreground">A reported question is hidden from practice until you approve (it was fine), mark it edited (you fixed the content file and re-ran content:verify + seed), or reject it (keep it out).</p>
      {rows.length === 0 && <p className="text-muted-foreground">No reports.</p>}
      <ul className="space-y-3">
        {rows.map(({ i, q }) => (
          <li key={i.id} className="rounded-xl border p-3 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-warn/15 px-2 text-xs text-warn">{i.kind.replace("_", " ")}</span>
              <span className="font-mono text-xs">{i.questionId}</span>
              <span className="rounded-full border px-2 text-xs">{i.status}</span>
              <span className="ml-auto text-xs text-muted-foreground">{i.createdAt.toLocaleString("en-IN")}</span>
            </div>
            {i.note && <p className="mt-1 italic">“{i.note}”</p>}
            <p className="mt-2 whitespace-pre-wrap">{q.stem}</p>
            {q.code && <pre className="mt-1 max-h-56 overflow-auto rounded border bg-code-bg p-2 font-mono text-xs">{q.code}</pre>}
            <ul className="mt-1 text-xs">{q.options.map((o) => <li key={o.id} className={o.isCorrect ? "text-ok" : ""}>{o.isCorrect ? "✓" : "·"} {o.text}</li>)}</ul>
            {i.status === "open" && (
              <form action={resolveIssueAction} className="mt-2 flex gap-2">
                <input type="hidden" name="id" value={i.id} />
                <button name="decision" value="approved" className="rounded border px-2 py-1 text-xs hover:bg-muted">Approve (no problem)</button>
                <button name="decision" value="edited" className="rounded border px-2 py-1 text-xs hover:bg-muted">Edited &amp; re-verified</button>
                <button name="decision" value="rejected" className="rounded border border-bad/50 px-2 py-1 text-xs text-bad hover:bg-bad/10">Reject (keep hidden)</button>
              </form>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
