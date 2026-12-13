/** Coding problems (content/coding/<node-id>/*.json) with hidden tests and a reference solution. */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { z } from "zod";
import { CONTENT_DIR, type Syllabus } from "./syllabus";
import { Lang } from "./schemas";
import type { schema } from "@/lib/db";

const Test = z.object({ input: z.string(), output: z.string().optional() });

export const CodingProblem = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string(),
  difficulty: z.enum(["easy", "medium", "hard"]),
  nodeIds: z.array(z.string()).optional(),
  statement: z.string(),
  inputFormat: z.string(),
  outputFormat: z.string(),
  constraints: z.string(),
  samples: z.array(z.object({ input: z.string(), output: z.string(), explanation: z.string().optional() })).min(1),
  tests: z.array(Test).min(10),
  timeLimitMs: z.number().int().positive().default(2000),
  memoryLimitMb: z.number().int().positive().default(256),
  starter: z.partialRecord(Lang, z.string()).default({}),
  /** Reference solution: the expected outputs are produced by it and re-checked by content:verify. */
  reference: z.object({ lang: Lang, code: z.string() }),
});
export type CodingProblem = z.infer<typeof CodingProblem>;

export function problemHash(p: CodingProblem) {
  return crypto.createHash("sha256").update(JSON.stringify({ t: p.tests, r: p.reference, s: p.samples })).digest("hex").slice(0, 16);
}

export function loadCodingFiles(): { problems: (CodingProblem & { file: string; folder: string })[]; errors: string[] } {
  const dir = path.join(CONTENT_DIR, "coding");
  const problems: (CodingProblem & { file: string; folder: string })[] = [];
  const errors: string[] = [];
  if (!fs.existsSync(dir)) return { problems, errors };
  for (const node of fs.readdirSync(dir)) {
    const nd = path.join(dir, node);
    if (!fs.statSync(nd).isDirectory()) continue;
    for (const f of fs.readdirSync(nd).filter((x) => x.endsWith(".json"))) {
      const rel = `coding/${node}/${f}`;
      try {
        const raw = JSON.parse(fs.readFileSync(path.join(nd, f), "utf8"));
        for (const [i, item] of (Array.isArray(raw) ? raw : [raw]).entries()) {
          const p = CodingProblem.safeParse(item);
          if (p.success) problems.push({ ...p.data, file: rel, folder: node });
          else errors.push(`${rel}[${i}]: ${p.error.issues.slice(0, 3).map((x) => `${x.path.join(".")}: ${x.message}`).join("; ")}`);
        }
      } catch (e) { errors.push(`${rel}: ${e instanceof Error ? e.message : e}`); }
    }
  }
  return { problems, errors };
}

export function loadCodingProblems(syl: Syllabus): { problems: (typeof schema.codingProblems.$inferInsert)[]; errors: string[] } {
  const { problems, errors } = loadCodingFiles();
  const ledger = (() => { try { return JSON.parse(fs.readFileSync(path.join(CONTENT_DIR, "verification", "coding.json"), "utf8")) as Record<string, string>; } catch { return {}; } })();
  const out: (typeof schema.codingProblems.$inferInsert)[] = [];
  for (const p of problems) {
    const nodeIds = p.nodeIds ?? [p.folder];
    for (const n of nodeIds) if (!syl.byId.get(n)?.isLeaf) errors.push(`${p.file}: unknown leaf ${n}`);
    if (p.tests.some((t) => t.output === undefined)) errors.push(`${p.file} ${p.id}: tests without expected output (run npm run content:verify -- --fill-coding)`);
    out.push({
      id: p.id, nodeIds, title: p.title, difficulty: p.difficulty,
      statement: `${p.statement}\n\nInput\n${p.inputFormat}\n\nOutput\n${p.outputFormat}`, constraints: p.constraints,
      samples: p.samples, hiddenTests: p.tests.map((t) => ({ input: t.input, output: t.output ?? "" })),
      timeLimitMs: p.timeLimitMs, memoryLimitMb: p.memoryLimitMb, starter: p.starter,
      verified: ledger[p.id] === problemHash(p),
    });
  }
  return { problems: out, errors };
}
