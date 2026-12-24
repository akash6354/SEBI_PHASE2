/**
 * npm run content:verify [-- --node ds.stack --force --concurrency 4]
 * Runs every question through the verification pipeline (SPEC §9.3) and records the result in the ledger.
 * Exits non-zero when any question fails; failed questions are never served.
 */
import postgres from "postgres";
import { loadSyllabus } from "@/lib/content/syllabus";
import { loadAuthoredQuestions, type QuestionRow } from "@/lib/content/questions";
import { validateQuestionRefs } from "@/lib/content/validate";
import { verifyQuestion } from "@/lib/verify/verify-question";
import { readLedger, writeLedger, readBlindPasses, readTraces, writeTraces, readNotAcceptedSolvers, acceptedPasses, type Ledger } from "@/lib/verify/ledger";
import { recordPythonTrace } from "@/lib/trace/python";
import { normalizeOutput } from "@/lib/runner/piston";
import { verifyCoding } from "@/lib/coding/verify";
import { run, runtimesAvailable } from "@/lib/runner/piston";
import { loadTemplatePoolRows } from "@/lib/content/pool";
import { loadLessons } from "@/lib/content/lessons";
import { extractWorkedExamples, verifyWorkedExample } from "@/lib/verify/worked-examples";

const args = process.argv.slice(2);
const flag = (n: string) => args.includes(`--${n}`);
const opt = (n: string) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : undefined; };

async function pool<T>(items: T[], n: number, fn: (x: T, i: number) => Promise<void>) {
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (next < items.length) { const i = next++; await fn(items[i], i); }
  }));
}

/** Near-duplicate check with pg_trgm on normalised stem + code (SPEC §9.3). */
async function nearDuplicates(rows: QuestionRow[]): Promise<Map<string, string>> {
  const dupes = new Map<string, string>();
  const url = process.env.DATABASE_URL ?? "postgres://dryrun:dryrun@localhost:5435/dryrun";
  let sql: ReturnType<typeof postgres> | null = null;
  try {
    sql = postgres(url, { max: 1, onnotice: () => {}, connect_timeout: 3 });
    await sql`CREATE EXTENSION IF NOT EXISTS pg_trgm`;
    await sql`CREATE TEMP TABLE IF NOT EXISTS dupcheck (id text, grp text, lang text, txt text)`;
    await sql`TRUNCATE dupcheck`;
    const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
    const data = rows.filter((r) => r.source === "authored").map((r) => ({ id: r.id, grp: r.groupId, lang: r.language ?? "", txt: norm(`${r.stem} ${r.code ?? ""} ${r.options.map((o) => o.text).join(" ")}`) }));
    for (let i = 0; i < data.length; i += 500) await sql`INSERT INTO dupcheck ${sql(data.slice(i, i + 500))}`;
    // A trigram GIN index lets the % join use index lookups instead of comparing every pair of rows.
    await sql`CREATE INDEX IF NOT EXISTS dupcheck_trgm ON dupcheck USING gin (txt gin_trgm_ops)`;
    await sql`ANALYZE dupcheck`;
    await sql`SET pg_trgm.similarity_threshold = 0.92`;
    const hits = await sql<{ a: string; b: string; s: number }[]>`
      SELECT a.id AS a, b.id AS b, similarity(a.txt, b.txt) AS s
      FROM dupcheck a JOIN dupcheck b ON a.lang = b.lang AND a.grp < b.grp AND a.txt % b.txt`;
    for (const h of hits) dupes.set(h.b, `${h.a} (similarity ${h.s.toFixed(2)})`);
  } catch (e) {
    console.warn(`! near-duplicate check skipped (database unavailable: ${e instanceof Error ? e.message : e})`);
  } finally {
    await sql?.end();
  }
  return dupes;
}

async function main() {
  const t0 = Date.now();
  const syl = loadSyllabus();
  const { rows: authored, errors } = loadAuthoredQuestions();
  const refErrors = validateQuestionRefs(authored, syl);
  if (errors.length || refErrors.length) {
    console.error("Content validation failed:\n  - " + [...errors, ...refErrors].join("\n  - "));
    process.exit(1);
  }
  const templateRows = await loadTemplatePoolRows(syl, { onlyMissing: false });
  if (templateRows.errors.length) { console.error("Template errors:\n  - " + templateRows.errors.join("\n  - ")); process.exit(1); }
  if (templateRows.stale.length) console.warn(`! template pools out of date (run npm run content:pool): ${templateRows.stale.join(", ")}`);
  const nodeFilter = opt("node");
  const all = [...authored, ...templateRows.rows];
  const rows = nodeFilter ? all.filter((r) => r.nodeIds.some((n) => n.startsWith(nodeFilter))) : all;
  const force = flag("force");
  const concurrency = Number(opt("concurrency") ?? 4);

  const rts = await runtimesAvailable();
  const pistonUp = rts.length > 0;
  if (!pistonUp) console.warn("! Piston is not reachable: code questions cannot be (re)verified now.");

  const ledger: Ledger = readLedger();
  const blind = readBlindPasses();
  const notAccepted = readNotAcceptedSolvers();
  const traces = readTraces();
  const dupes = await nearDuplicates(all);
  let checked = 0, skipped = 0, passed = 0, failed = 0, pending = 0;
  const failures: string[] = [];
  const advisoryWarnings: string[] = [];

  await pool(rows, concurrency, async (r) => {
    const prev = ledger[r.id];
    const isTheory = r.input.verify.kind === "theory";
    // Theory results depend on the solver policy, so they are re-evaluated every run (cheap: no execution).
    if (!force && !isTheory && prev && prev.hash === r.contentHash && prev.ok && !dupes.has(r.id)) { skipped++; return; }
    if (r.source === "template") { skipped++; return; } // pool instances are verified by content:pool
    if (!isTheory && !pistonUp) { failed++; failures.push(`${r.id}: Piston unavailable`); return; }
    const allPasses = blind[`${r.id}@${r.contentHash}`] ?? [];
    const passes = acceptedPasses(allPasses, notAccepted);
    const advisory = allPasses.filter((p) => !passes.includes(p));
    if (isTheory && passes.length < 2 && !passes.some((p) => p.solver.startsWith("claude-review"))) {
      // Not a failure: the question waits in the review queue for its two blind passes (npm run content:blind).
      ledger[r.id] = { hash: r.contentHash, ok: false, verifiedAt: new Date().toISOString(), log: ["PENDING two independent blind passes from accepted solvers (review queue)"] };
      pending++;
      return;
    }
    const res = await verifyQuestion(r, run, { blindPasses: passes, advisory });
    let ok = res.ok;
    const log = [...res.log];
    if (dupes.has(r.id)) { ok = false; log.push(`REJECT near-duplicate of ${dupes.get(r.id)}`); }
    ledger[r.id] = { hash: r.contentHash, ok, verifiedAt: new Date().toISOString(), log };
    // Python questions also get a recorded execution trace for trace mode (SPEC §9.3 "Traces").
    if (ok && r.language === "python" && r.code && r.watchedVars.length && r.input.verify.kind !== "compute" && r.input.verify.kind !== "fill_line") {
      const tr = await recordPythonTrace(r.code, r.watchedVars, run);
      const plain = await run({ lang: "python", code: r.code });
      if (tr && tr.out === normalizeOutput(plain.stdout)) traces[`${r.id}@${r.contentHash}`] = tr.steps;
    }
    checked++;
    if (ok) passed++;
    if (ok && log.some((l) => l.startsWith("ADVISORY"))) advisoryWarnings.push(`${r.id}: ${log.filter((l) => l.startsWith("ADVISORY")).join(" | ")}`);
    if (!ok) { failed++; failures.push(`${r.id}: ${log.filter((l) => /REJECT|error/.test(l)).join(" | ") || log.join(" | ")}`); }
    if (checked % 25 === 0) { process.stdout.write(`  …${checked} verified\n`); writeLedger(ledger); }
  });

  // Drop ledger entries for questions that no longer exist.
  const ids = new Set(all.map((r) => r.id));
  for (const k of Object.keys(ledger)) if (!ids.has(k)) delete ledger[k];
  writeLedger(ledger);
  writeTraces(traces);

  const totalOk = all.filter((r) => r.preVerified || (ledger[r.id]?.ok && ledger[r.id]?.hash === r.contentHash)).length;
  console.log(`\ncontent:verify — ${rows.length} rows in scope: ${checked} checked (${passed} passed, ${failed} failed), ${pending} theory rows awaiting blind passes, ${skipped} unchanged`);
  console.log(`verified and servable: ${totalOk}/${all.length} rows (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
  if (advisoryWarnings.length) {
    console.log(`
Advisory solvers disagree with ${advisoryWarnings.length} reviewed question(s) — re-check these:`);
    for (const w of advisoryWarnings) console.log("  ? " + w);
  }
  if (pistonUp) {
    // Lesson worked examples: the stated output must be what the program actually prints.
    let weOk = 0;
    for (const lesson of loadLessons().lessons) {
      const { examples, errors } = extractWorkedExamples(lesson.body);
      failures.push(...errors.map((e) => `lesson ${lesson.nodeId} ${e}`));
      for (const ex of examples) {
        const err = await verifyWorkedExample(ex, run);
        if (err) failures.push(`lesson ${lesson.nodeId} ${ex.id} (${ex.lang}): ${err}`);
        else weOk++;
      }
    }
    console.log(`lesson worked examples: ${weOk} verified by execution`);
    const c = await verifyCoding({ fill: flag("fill-coding") });
    console.log(`coding problems: ${c.ok} verified against their reference solutions${c.failed.length ? `, ${c.failed.length} failed` : ""}`);
    failures.push(...c.failed.map((f) => `coding ${f}`));
  }
  if (failures.length) {
    console.log(`\nFailures (${failures.length}) — these are NOT served:`);
    for (const f of failures.slice(0, 80)) console.log("  ✗ " + f);
    if (failures.length > 80) console.log(`  … and ${failures.length - 80} more`);
    process.exit(1);
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
