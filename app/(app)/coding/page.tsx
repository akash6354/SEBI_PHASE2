import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { CheckCircle2, CircleDashed } from "lucide-react";
import { requireUser } from "@/lib/identity";
import { db, schema } from "@/lib/db";
import { cn } from "@/lib/utils";
import { StartCodingMock } from "./start-coding-mock";

export const metadata = { title: "Coding" };

const DIFFS = ["easy", "medium", "hard"] as const;
const DIFF_LABEL: Record<string, string> = { easy: "Easy", medium: "Medium", hard: "Hard" };
const DIFF_COLOR: Record<string, string> = { easy: "text-easy", medium: "text-medium", hard: "text-hard" };

export default async function CodingIndex({ searchParams }: PageProps<"/coding">) {
  const user = await requireUser();
  const sp = await searchParams;
  const filter = typeof sp.d === "string" && (DIFFS as readonly string[]).includes(sp.d) ? sp.d : null;
  const all = await db.select().from(schema.codingProblems).where(eq(schema.codingProblems.verified, true));
  const order = (d: string) => DIFFS.indexOf(d as (typeof DIFFS)[number]);
  all.sort((a, b) => order(a.difficulty) - order(b.difficulty) || a.title.localeCompare(b.title));
  const subs = await db.select({ p: schema.codingSubmissions.problemId, v: schema.codingSubmissions.verdict }).from(schema.codingSubmissions).where(eq(schema.codingSubmissions.userId, user.id)).orderBy(desc(schema.codingSubmissions.createdAt));
  const solved = new Set(subs.filter((s) => s.v === "Accepted").map((s) => s.p));
  const tried = new Set(subs.map((s) => s.p));
  const problems = filter ? all.filter((p) => p.difficulty === filter) : all;
  const count = (d: string) => all.filter((p) => p.difficulty === d);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="flex flex-wrap items-end gap-3">
        <div>
          <h1 className="text-3xl">Coding problems</h1>
          <p className="mt-1 max-w-2xl text-muted-foreground">Write a full program in C, C++, Java or Python; it is judged against hidden tests with a time limit. Useful if the exam brings back its programming test.</p>
        </div>
        <span className="ml-auto"><StartCodingMock /></span>
      </header>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-lg bg-card px-5 py-3 text-sm">
        <span><b className="text-lg tabular-nums">{solved.size}</b><span className="text-muted-foreground"> of {all.length} solved</span></span>
        {DIFFS.map((d) => {
          const list = count(d);
          return <span key={d} className="tabular-nums"><span className={DIFF_COLOR[d]}>{DIFF_LABEL[d]}</span> <span className="text-muted-foreground">{list.filter((p) => solved.has(p.id)).length}/{list.length}</span></span>;
        })}
      </div>

      <div>
        <nav className="mb-2 flex gap-1" aria-label="Filter by difficulty">
          {[null, ...DIFFS].map((d) => (
            <Link
              key={d ?? "all"}
              href={d ? `/coding?d=${d}` : "/coding"}
              aria-current={filter === d ? "page" : undefined}
              className={cn("rounded-full px-3 py-1 text-sm", filter === d ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground")}
            >
              {d ? DIFF_LABEL[d] : "All"}
            </Link>
          ))}
        </nav>
        <div className="overflow-hidden rounded-lg bg-card">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-muted-foreground">
                <th className="w-12 px-4 py-2.5 font-normal"><span className="sr-only">Status</span></th>
                <th className="py-2.5 font-normal">Title</th>
                <th className="w-28 px-4 py-2.5 font-normal">Difficulty</th>
              </tr>
            </thead>
            <tbody>
              {problems.map((p, k) => (
                <tr key={p.id} className={cn("hover:bg-muted/60", k % 2 === 1 && "bg-muted/30")}>
                  <td className="px-4 py-2.5">
                    {solved.has(p.id) ? <CheckCircle2 className="size-4 text-ok" aria-label="Solved" />
                      : tried.has(p.id) ? <CircleDashed className="size-4 text-medium" aria-label="Attempted" /> : null}
                  </td>
                  <td className="py-2.5"><Link href={`/coding/${p.id}`} className="font-medium hover:text-brand">{p.title}</Link></td>
                  <td className={cn("px-4 py-2.5", DIFF_COLOR[p.difficulty])}>{DIFF_LABEL[p.difficulty] ?? p.difficulty}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
