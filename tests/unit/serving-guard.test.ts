/**
 * "Never serve an unverified question" (CLAUDE.md): every place that reads the questions table must filter on
 * SERVABLE (verified AND active), unless it is listed below with the reason it never shows a question to the learner.
 * A new lookup without the filter, or a stale allowlist entry, fails this test.
 */
import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();
const PATTERN = /db\.query\.questions\.find(First|Many)\(|\.from\(schema\.questions\)|[iI]nnerJoin\(schema\.questions\b/g;

/** file → number of lookups that may skip the filter, and why. */
const ALLOW: Record<string, { n: number; why: string }> = {
  "lib/learner/actions.ts": { n: 1, why: "report issue: hides the question group, shows nothing" },
  "lib/learner/record.ts": { n: 2, why: "grades an answer already given / reads doubt metadata (group, type)" },
  "lib/learner/session.ts": { n: 2, why: "metadata (group, type) of answered and doubted questions" },
  "lib/learner/data.ts": { n: 1, why: "attempt history joined with question metadata for the engine" },
  "app/api/doubts/route.ts": { n: 1, why: "flags an attempt 'not sure'; returns no question" },
  "app/api/questions/[id]/trace/route.ts": { n: 1, why: "recorded trace of a question already served (the Python fallback filters)" },
  "app/admin/actions.ts": { n: 3, why: "admin review of reported questions" },
  "app/admin/review/page.tsx": { n: 1, why: "admin review queue: lists exactly the unverified rows" },
  "app/admin/issues/page.tsx": { n: 1, why: "admin issue list" },
};

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return f === "node_modules" ? [] : files(p);
    return /\.(ts|tsx)$/.test(f) ? [p] : [];
  });
}

describe("serving guard", () => {
  const unfiltered = new Map<string, number>();
  for (const f of [...files(join(ROOT, "lib")), ...files(join(ROOT, "app"))]) {
    const src = readFileSync(f, "utf8");
    for (const m of src.matchAll(PATTERN)) {
      // The statement from the lookup to its end: the filter, if any, is in its where clause.
      const end = src.indexOf(";", m.index);
      const stmt = src.slice(m.index, end === -1 ? undefined : end);
      if (/SERVABLE|verified, true/.test(stmt)) continue;
      const rel = relative(ROOT, f).replace(/\\/g, "/");
      unfiltered.set(rel, (unfiltered.get(rel) ?? 0) + 1);
    }
  }

  it("every question lookup that can reach the learner filters on SERVABLE", () => {
    const bad = [...unfiltered].filter(([f, n]) => n > (ALLOW[f]?.n ?? 0)).map(([f, n]) => `${f}: ${n} unfiltered lookup(s)`);
    expect(bad).toEqual([]);
  });

  it("the allowlist has no stale entries", () => {
    const stale = Object.entries(ALLOW).filter(([f, a]) => (unfiltered.get(f) ?? 0) !== a.n).map(([f, a]) => `${f}: allowed ${a.n}, found ${unfiltered.get(f) ?? 0}`);
    expect(stale).toEqual([]);
  });
});
