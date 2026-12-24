/** Verifies coding problems: the reference solution must reproduce every sample and hidden-test output. */
import fs from "node:fs";
import path from "node:path";
import { CONTENT_DIR } from "@/lib/content/syllabus";
import { loadCodingFiles, problemHash } from "@/lib/content/coding";
import { normalizeOutput, run } from "@/lib/runner/piston";
import { writeFileRobust } from "@/lib/verify/ledger";

const LEDGER = path.join(CONTENT_DIR, "verification", "coding.json");

export async function verifyCoding(opts: { fill: boolean }): Promise<{ ok: number; failed: string[] }> {
  const { problems, errors } = loadCodingFiles();
  const failed = [...errors];
  let ledger: Record<string, string> = {};
  try { ledger = JSON.parse(fs.readFileSync(LEDGER, "utf8")); } catch { /* new */ }
  let ok = 0;
  for (const p of problems) {
    let lastFailure = "";
    const exec = async (input: string) => {
      const r = await run({ lang: p.reference.lang, code: p.reference.code, stdin: input, runTimeoutMs: Math.max(5000, p.timeLimitMs * 2) });
      if (r.outcome !== "ok") lastFailure = `${r.outcome}: ${r.stderr.slice(0, 120)}`;
      return r.outcome === "ok" ? normalizeOutput(r.stdout) : null;
    };
    let bad = "";
    for (const s of p.samples) {
      const got = await exec(s.input);
      if (got !== normalizeOutput(s.output)) {
        bad = got === null ? `reference did not run cleanly on a sample (${lastFailure})` : `sample output differs from the reference (${JSON.stringify(got.slice(0, 60))})`;
        break;
      }
    }
    if (!bad && opts.fill && p.tests.some((t) => t.output === undefined)) {
      const file = path.join(CONTENT_DIR, p.file);
      const raw = JSON.parse(fs.readFileSync(file, "utf8")) as { id: string; tests: { input: string; output?: string }[] }[];
      const target = raw.find((x) => x.id === p.id)!;
      for (const t of target.tests) if (t.output === undefined) {
        const got = await exec(t.input);
        if (got === null) { bad = "reference fails on a test"; break; }
        t.output = got;
      }
      fs.writeFileSync(file, JSON.stringify(raw, null, 2) + "\n");
      p.tests = target.tests;
    }
    if (!bad) for (const [i, t] of p.tests.entries()) {
      if (t.output === undefined) { bad = `test ${i + 1} has no expected output`; break; }
      const got = await exec(t.input);
      if (got !== normalizeOutput(t.output)) { bad = `test ${i + 1}: reference output differs from the stored expected output`; break; }
    }
    if (bad) { failed.push(`${p.id}: ${bad}`); delete ledger[p.id]; }
    else { ledger[p.id] = problemHash(p); ok++; }
  }
  fs.mkdirSync(path.dirname(LEDGER), { recursive: true });
  writeFileRobust(LEDGER, JSON.stringify(ledger, null, 1) + "\n");
  return { ok, failed };
}
