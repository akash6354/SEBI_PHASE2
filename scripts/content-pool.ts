/**
 * npm run content:pool [-- --template tpl-x --force --concurrency 6]
 * Generates template instances, verifies each in Piston (answer + mutants), and records the verified
 * outputs in content/pool/<template-id>.json. Rebuilds a pool only when the template source changed.
 */
import { loadTemplates, readPool, writePool, verifyInstance, instanceKey, type PoolRecord } from "@/lib/templates/pool";
import { run, runtimesAvailable } from "@/lib/runner/piston";
import { recordPythonTrace } from "@/lib/trace/python";
import { loadSyllabus } from "@/lib/content/syllabus";

const args = process.argv.slice(2);
const opt = (n: string) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : undefined; };
const force = args.includes("--force");
const concurrency = Number(opt("concurrency") ?? 6);

async function pool<T>(items: T[], n: number, fn: (x: T) => Promise<void>) {
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) await fn(items[i++]); }));
}

async function main() {
  if (!(await runtimesAvailable()).length) { console.error("Piston is not reachable; start it with docker compose up -d piston"); process.exit(1); }
  const syl = loadSyllabus();
  const { templates, errors } = await loadTemplates();
  if (errors.length) { console.error("Template errors:\n  - " + errors.join("\n  - ")); process.exit(1); }
  const only = opt("template");
  let total = 0;
  for (const { template: t, sourceHash, file } of templates) {
    if (only && t.id !== only) continue;
    for (const n of t.nodeIds) if (!syl.byId.get(n)?.isLeaf) throw new Error(`${file}: unknown leaf ${n}`);
    const prev = readPool(t.id);
    if (!force && prev && prev.version === t.version && prev.sourceHash === sourceHash) {
      console.log(`= ${t.id}: up to date (${prev.records.length} verified instances)`);
      total += prev.records.length;
      continue;
    }
    const t0 = Date.now();
    const seen = new Set<string>();
    const jobs: { seed: number; lang: (typeof t.languages)[number] }[] = [];
    const instances = new Map<number, ReturnType<typeof t.generate>>();
    for (let seed = 1; seed <= t.seeds; seed++) {
      const inst = t.generate(seed);
      if (!inst) continue;
      const k = instanceKey(inst);
      if (seen.has(k)) continue; // distinct instances only
      seen.add(k);
      instances.set(seed, inst);
      for (const lang of t.languages) if (inst.code[lang]) jobs.push({ seed, lang });
    }
    const records: PoolRecord[] = [];
    let rejected = 0;
    const reasons = new Map<string, number>();
    await pool(jobs, concurrency, async ({ seed, lang }) => {
      const inst = instances.get(seed)!;
      const r = await verifyInstance(inst, lang, run);
      if ("reject" in r) { rejected++; const k = r.reject.slice(0, 40); reasons.set(k, (reasons.get(k) ?? 0) + 1); return; }
      const rec: PoolRecord = { seed, lang, answer: r.answer, wrong: r.wrong };
      if (lang === "python") {
        const tr = await recordPythonTrace(inst.code.python!, inst.watchedVars, run);
        if (tr && tr.out === r.answer) rec.trace = tr.steps;
      }
      records.push(rec);
    });
    records.sort((a, b) => a.seed - b.seed || a.lang.localeCompare(b.lang));
    writePool({ templateId: t.id, version: t.version, sourceHash, generatedAt: new Date().toISOString(), records, rejected });
    total += records.length;
    const groups = new Set(records.map((r) => r.seed)).size;
    console.log(`✓ ${t.id}: ${records.length} verified instances (${groups} distinct, ${rejected} rejected${reasons.size ? ": " + [...reasons].map(([k, v]) => `${v}× ${k}`).join("; ") : ""}) in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  console.log(`\ncontent:pool — ${total} verified template instances in the pool`);
}
main().catch((e) => { console.error(e); process.exit(1); });
