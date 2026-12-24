/**
 * Worked examples in lessons state their program's output. That output is content too, so it is checked
 * by running the program in Piston (same strict flags as questions) — never trusted as written.
 */
import { LANGS, type Lang } from "@/lib/content/schemas";
import { normalizeOutput, type RunRequest, type RunResult } from "@/lib/runner/piston";

export type WorkedExampleCode = { id: string; lang: Lang; code: string; output: string };

/** Undoes JS template-literal escaping used inside code={`...`} in MDX. */
function unescapeTemplate(s: string): string {
  return s.replace(/\\([\\`$])/g, "$1");
}

/** Pulls lang, code and output out of every <WorkedExample …> in an MDX body. Pure; unit-tested. */
export function extractWorkedExamples(body: string): { examples: WorkedExampleCode[]; errors: string[] } {
  const examples: WorkedExampleCode[] = [];
  const errors: string[] = [];
  const starts = [...body.matchAll(/<WorkedExample\b/g)].map((m) => m.index!);
  for (let i = 0; i < starts.length; i++) {
    const chunk = body.slice(starts[i], starts[i + 1] ?? body.length);
    const id = /\bid="([^"]+)"/.exec(chunk)?.[1] ?? `#${i + 1}`;
    const lang = /\blang="([^"]+)"/.exec(chunk)?.[1];
    const codeStart = chunk.indexOf("code={`");
    const codeEnd = codeStart >= 0 ? chunk.indexOf("`}", codeStart + 7) : -1;
    const output = /\boutput="([^"]*)"/.exec(chunk)?.[1];
    // lang="text" marks a prose worked example (Track E, D-029): nothing to execute, so it is not checked here.
    if (lang === "text") continue;
    if (!lang || !(LANGS as readonly string[]).includes(lang)) { errors.push(`${id}: missing or unknown lang`); continue; }
    if (codeStart < 0 || codeEnd < 0) { errors.push(`${id}: no code={\`…\`} block`); continue; }
    if (output === undefined) { errors.push(`${id}: no output="…" attribute`); continue; }
    examples.push({ id, lang: lang as Lang, code: unescapeTemplate(chunk.slice(codeStart + 7, codeEnd)), output });
  }
  return { examples, errors };
}

/** Runs one example three times; it must compile cleanly, run deterministically and print exactly `output`. */
export async function verifyWorkedExample(ex: WorkedExampleCode, runner: (r: RunRequest) => Promise<RunResult>): Promise<string | null> {
  const outs: string[] = [];
  for (let i = 0; i < 3; i++) {
    const r = await runner({ lang: ex.lang, code: ex.code, strict: true });
    if (r.outcome !== "ok") return `${r.outcome}: ${(r.compileOutput || r.stderr).slice(0, 200)}`;
    if (r.warnings.length) return `compiler warnings: ${r.warnings[0]}`;
    outs.push(normalizeOutput(r.stdout));
  }
  if (new Set(outs).size > 1) return "nondeterministic output";
  if (outs[0] !== normalizeOutput(ex.output)) return `stated output ${JSON.stringify(ex.output)} but the program prints ${JSON.stringify(outs[0])}`;
  return null;
}
