/**
 * Spot check (DoD §D): every Paper 2 question type is reachable, and nothing unverified has been served.
 * Usage: npx tsx scripts/check-serving.mts   — exits 1 on a failure.
 */
import { sql } from "@/lib/db";
import { CODE_TYPES, MCQ_TYPES, TYPE_LABEL } from "@/lib/content/schemas";

async function main() {
  const failures: string[] = [];
  const byType = await sql<{ type: string; servable: number; total: number }[]>`
    select type, count(*) filter (where verified and status = 'active')::int as servable, count(*)::int as total from questions group by type`;
  const t = new Map(byType.map((r) => [r.type, r]));
  const [{ coding }] = await sql<{ coding: number }[]>`select count(*)::int as coding from coding_problems where verified`;

  console.log("Paper 2 question types (SPEC §6.4):");
  for (const type of CODE_TYPES) {
    if (type === "coding") {
      console.log(`  ${TYPE_LABEL[type].padEnd(24)} ${String(coding).padStart(6)} verified coding problems (coding mode)`);
      if (!coding) failures.push("no verified coding problems");
      continue;
    }
    const r = t.get(type);
    const inPlayer = MCQ_TYPES.includes(type);
    console.log(`  ${TYPE_LABEL[type].padEnd(24)} ${String(r?.servable ?? 0).padStart(6)} servable of ${r?.total ?? 0}${inPlayer ? "" : "  ✗ not in MCQ_TYPES"}`);
    if (!r?.servable) failures.push(`${type}: no servable questions`);
    if (!inPlayer) failures.push(`${type}: not served by the player`);
  }

  const [held] = await sql<{ unverified: number; hidden: number; retired: number }[]>`
    select count(*) filter (where not verified)::int as unverified, count(*) filter (where verified and status = 'hidden')::int as hidden,
           count(*) filter (where status = 'retired')::int as retired from questions`;
  console.log(`Held back from learners: ${held.unverified} unverified, ${held.hidden} hidden (reported), ${held.retired} retired`);

  // Attempts are recorded only for served questions, so an attempt on a row that is not servable means either a
  // serving leak or a question retired / hidden after it was answered. The second is legitimate; list both.
  const leaks = await sql<{ id: string; verified: boolean; status: string; n: number; last: Date }[]>`
    select q.id, q.verified, q.status, count(*)::int as n, max(a.created_at) as last
    from attempts a join questions q on q.id = a.question_id
    where not (q.verified and q.status = 'active') group by q.id, q.verified, q.status order by last desc limit 20`;
  const unverifiedServed = leaks.filter((l) => !l.verified);
  console.log(`Attempts on rows not servable now: ${leaks.length} question(s)${leaks.length ? ` — ${leaks.map((l) => `${l.id} (${l.status}${l.verified ? "" : ", UNVERIFIED"})`).join(", ")}` : ""}`);
  if (unverifiedServed.length) failures.push(`attempts on never-verified questions: ${unverifiedServed.map((l) => l.id).join(", ")}`);

  await sql.end();
  if (failures.length) {
    console.log(`\n✗ ${failures.length} failure(s):\n  - ${failures.join("\n  - ")}`);
    process.exit(1);
  }
  console.log("\n✓ all 13 Paper 2 types reachable; no unverified question has been answered");
}

void main();
