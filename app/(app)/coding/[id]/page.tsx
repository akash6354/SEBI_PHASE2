import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { requireUser } from "@/lib/identity";
import { db, schema } from "@/lib/db";
import { settingsOf } from "@/lib/learner/data";
import { CodingWorkspace } from "./workspace";

export const metadata = { title: "Coding problem" };

export default async function ProblemPage({ params, searchParams }: PageProps<"/coding/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  const p = await db.query.codingProblems.findFirst({ where: eq(schema.codingProblems.id, id) });
  if (!p || !p.verified) notFound();
  return (
    <CodingWorkspace
      problem={{ id: p.id, title: p.title, difficulty: p.difficulty, statement: p.statement, constraints: p.constraints, samples: p.samples, starter: p.starter, timeLimitMs: p.timeLimitMs, hidden: p.hiddenTests.length }}
      mockId={typeof sp.mock === "string" ? sp.mock : null}
      defaultLang={settingsOf(user).preferredLanguages[0] ?? "python"}
    />
  );
}
