import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { requireUser } from "@/lib/identity";
import { db, schema } from "@/lib/db";
import { StartCodingMock } from "./start-coding-mock";

export const metadata = { title: "Coding mode" };

export default async function CodingIndex() {
  const user = await requireUser();
  const problems = await db.select().from(schema.codingProblems).where(eq(schema.codingProblems.verified, true));
  const subs = await db.select({ p: schema.codingSubmissions.problemId, v: schema.codingSubmissions.verdict }).from(schema.codingSubmissions).where(eq(schema.codingSubmissions.userId, user.id)).orderBy(desc(schema.codingSubmissions.createdAt));
  const solved = new Set(subs.filter((s) => s.v === "Accepted").map((s) => s.p));
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-2xl font-semibold">Coding mode</h1>
        <span className="ml-auto"><StartCodingMock /></span>
      </div>
      <p className="text-sm text-muted-foreground">Backup for a return to the programming-test pattern (2021–2024). Solutions run in C, C++, Java or Python against hidden tests with time limits. Needs internet.</p>
      <ul className="divide-y rounded-xl border">
        {problems.map((p) => (
          <li key={p.id} className="flex items-center gap-3 px-4 py-3 text-sm">
            <Link href={`/coding/${p.id}`} className="font-medium hover:underline">{p.title}</Link>
            <span className="rounded-full bg-muted px-2 text-xs">{p.difficulty}</span>
            <span className="ml-auto text-xs">{solved.has(p.id) ? <span className="text-ok">solved</span> : subs.some((s) => s.p === p.id) ? "attempted" : ""}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
