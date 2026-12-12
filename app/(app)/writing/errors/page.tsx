import { desc, eq, sql as dsql } from "drizzle-orm";
import { requireUser } from "@/lib/identity";
import { db, schema } from "@/lib/db";
import { FixOwnSentence } from "./fix-own";

export const metadata = { title: "Grammar error log" };

export default async function ErrorsPage() {
  const user = await requireUser();
  const byCat = await db.select({ category: schema.grammarErrors.category, n: dsql<number>`count(*)::int`, recent: dsql<number>`count(*) filter (where ${schema.grammarErrors.createdAt} > now() - interval '30 days')::int` })
    .from(schema.grammarErrors).where(eq(schema.grammarErrors.userId, user.id)).groupBy(schema.grammarErrors.category).orderBy(desc(dsql`2`));
  const recent = await db.select().from(schema.grammarErrors).where(eq(schema.grammarErrors.userId, user.id)).orderBy(desc(schema.grammarErrors.createdAt)).limit(40);
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <h1 className="text-2xl font-semibold">My grammar errors</h1>
      <p className="text-sm text-muted-foreground">Every correction from graded writing is logged by category. The drills below are built from your own sentences.</p>
      {byCat.length === 0 ? <p className="py-6 text-center text-muted-foreground">No errors logged yet. They appear after AI-graded submissions.</p> : (
        <>
          <div className="flex flex-wrap gap-2">{byCat.map((c) => <span key={c.category} className="rounded-full border px-3 py-1 text-sm">{c.category} <b>{c.n}</b> <span className="text-xs text-muted-foreground">({c.recent} in 30 d)</span></span>)}</div>
          <FixOwnSentence items={recent.map((r) => ({ id: r.id, category: r.category, original: r.original, corrected: r.corrected }))} />
        </>
      )}
    </div>
  );
}
