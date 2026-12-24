/** Builds and loads the verified template-instance pool (SPEC §9.2, §9.5). */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { pathToFileURL } from "node:url";
import { CONTENT_DIR } from "@/lib/content/syllabus";
import { normalizeOutput, type RunRequest, type RunResult } from "@/lib/runner/piston";
import type { Lang } from "@/lib/content/schemas";
import type { Template, TemplateInstance } from "./types";

export const TEMPLATE_DIR = path.join(CONTENT_DIR, "templates");
export const POOL_DIR = path.join(CONTENT_DIR, "pool");

export type PoolRecord = {
  seed: number;
  lang: Lang;
  answer: string;
  wrong: { tag: string; text: string }[];
  /** Recorded execution trace (Python) for trace mode. */
  trace?: unknown;
};
export type PoolFile = { templateId: string; version: string; sourceHash: string; generatedAt: string; records: PoolRecord[]; rejected: number };

export type LoadedTemplate = { template: Template; file: string; sourceHash: string };

export async function loadTemplates(): Promise<{ templates: LoadedTemplate[]; errors: string[] }> {
  const out: LoadedTemplate[] = [];
  const errors: string[] = [];
  if (!fs.existsSync(TEMPLATE_DIR)) return { templates: out, errors };
  const ids = new Set<string>();
  for (const node of fs.readdirSync(TEMPLATE_DIR).sort()) {
    const dir = path.join(TEMPLATE_DIR, node);
    if (!fs.statSync(dir).isDirectory()) continue;
    for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".ts")).sort()) {
      const file = path.join(dir, f);
      try {
        const mod = (await import(pathToFileURL(file).href)) as { template?: Template; default?: { template?: Template } };
        const t = mod.template ?? mod.default?.template;
        if (!t) { errors.push(`templates/${node}/${f}: no exported template`); continue; }
        if (ids.has(t.id)) errors.push(`templates/${node}/${f}: duplicate template id ${t.id}`);
        ids.add(t.id);
        if (!t.nodeIds.includes(node)) errors.push(`templates/${node}/${f}: template ${t.id} is not mapped to its folder node ${node}`);
        const sourceHash = crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex").slice(0, 16);
        out.push({ template: t, file: `templates/${node}/${f}`, sourceHash });
      } catch (e) {
        errors.push(`templates/${node}/${f}: ${e instanceof Error ? e.message : e}`);
      }
    }
  }
  return { templates: out, errors };
}

export function poolPath(templateId: string) {
  return path.join(POOL_DIR, `${templateId}.json`);
}

export function readPool(templateId: string): PoolFile | null {
  try { return JSON.parse(fs.readFileSync(poolPath(templateId), "utf8")) as PoolFile; } catch { return null; }
}

export function writePool(p: PoolFile) {
  fs.mkdirSync(POOL_DIR, { recursive: true });
  fs.writeFileSync(poolPath(p.templateId), JSON.stringify(p) + "\n");
}

type Runner = (req: RunRequest) => Promise<RunResult>;

const ok = (r: RunResult) => r.outcome === "ok" && r.warnings.length === 0;

/**
 * Option text for the outcome of one run (error_class templates). The label is derived from the execution, never
 * written by hand: a compile or syntax error, a run that prints and then fails, or a clean run with its output.
 * Sanitizer reports, timeouts, warnings and runner errors give null (not a plausible, verified option).
 */
export function outcomeLabel(lang: Lang, r: RunResult): string | null {
  const syntax = lang === "python" && r.outcome === "runtime_error" && /^(SyntaxError|IndentationError)\b/m.test(r.stderr);
  if (r.outcome === "compile_error" || syntax) return lang === "python" ? "SyntaxError before anything runs" : "Compile error";
  const out = normalizeOutput(r.stdout).split("\n").filter(Boolean).join(" / ");
  if (r.outcome === "runtime_error") return out ? `It prints ${out}, then stops with a runtime error` : "Runtime error before printing anything";
  if (r.outcome === "ok" && r.warnings.length === 0 && out) return `It prints ${out}`;
  return null;
}

async function verifyClassified(inst: TemplateInstance, lang: Lang, run: Runner): Promise<{ answer: string; wrong: { tag: string; text: string }[] } | { reject: string }> {
  const code = inst.code[lang];
  if (!code) return { reject: "no code" };
  const labels: string[] = [];
  for (let i = 0; i < 3; i++) {
    const r = await run({ lang, code, strict: true, runTimeoutMs: 2000 });
    const label = outcomeLabel(lang, r);
    if (!label) return { reject: `answer program: ${r.outcome}${r.warnings.length ? " (warnings)" : ""}` };
    labels.push(label);
  }
  if (new Set(labels).size > 1) return { reject: "nondeterministic outcome" };
  const answer = labels[0];
  const wrong: { tag: string; text: string }[] = [];
  for (const m of inst.mutations) {
    const mc = m.code[lang];
    if (!mc) continue;
    const text = outcomeLabel(lang, await run({ lang, code: mc, strict: true, runTimeoutMs: 2000 }));
    if (!text || text === answer || wrong.some((w) => w.text === text)) continue;
    wrong.push({ tag: m.tag, text });
    if (wrong.length === 3) break;
  }
  if (wrong.length < 3) return { reject: `only ${wrong.length} distinct wrong outcomes` };
  return { answer, wrong };
}

/**
 * Verifies one instance in one language. Returns null (rejected) unless:
 *  - the answer program runs cleanly 3 times with identical output (no UB, no warnings, deterministic),
 *  - the shown program (if different) also runs cleanly,
 *  - at least 3 mutations run cleanly and give DISTINCT outputs that differ from the answer.
 */
export async function verifyInstance(inst: TemplateInstance, lang: Lang, run: Runner): Promise<{ answer: string; wrong: { tag: string; text: string }[] } | { reject: string }> {
  if (inst.classifyOutcome) return verifyClassified(inst, lang, run);
  const answerCode = inst.answerCode?.[lang] ?? inst.code[lang];
  if (!answerCode) return { reject: "no code" };
  const outs: string[] = [];
  for (let i = 0; i < 3; i++) {
    const r = await run({ lang, code: answerCode, strict: true });
    if (!ok(r)) return { reject: `answer program: ${r.outcome}${r.warnings.length ? " (warnings)" : ""} ${r.stderr.slice(0, 120)}` };
    outs.push(normalizeOutput(r.stdout));
  }
  if (new Set(outs).size > 1) return { reject: "nondeterministic" };
  const answer = outs[0];
  if (!answer) return { reject: "empty output" };
  if (inst.answerCode?.[lang]) {
    const shown = await run({ lang, code: inst.code[lang]!, strict: true });
    if (!ok(shown)) return { reject: `shown program: ${shown.outcome}` };
  }
  const wrong: { tag: string; text: string }[] = [];
  for (const m of inst.mutations) {
    const code = m.code[lang];
    if (!code) continue;
    const r = await run({ lang, code, strict: true });
    if (!ok(r)) continue; // a mutant that crashes or has UB is not a plausible output option
    const text = normalizeOutput(r.stdout);
    if (!text || text === answer || wrong.some((w) => w.text === text)) continue;
    wrong.push({ tag: m.tag, text });
    if (wrong.length === 3) break;
  }
  if (wrong.length < 3) return { reject: `only ${wrong.length} distinct wrong outputs` };
  return { answer, wrong };
}

export function instanceKey(inst: TemplateInstance): string {
  return crypto.createHash("sha256").update(JSON.stringify(inst.params)).digest("hex").slice(0, 16);
}
