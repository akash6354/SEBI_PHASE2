/**
 * Turns verified pool records back into question rows. Code is regenerated from the template (deterministic
 * per seed); answers and wrong options come only from the recorded Piston outputs.
 */
import type { Syllabus } from "./syllabus";
import { hash, seededShuffle, type QuestionRow, type OptionRow } from "./questions";
import { loadTemplates, readPool } from "@/lib/templates/pool";
import { QuestionInput } from "./schemas";

export async function loadTemplatePoolRows(syl: Syllabus, _opts: { onlyMissing: boolean }): Promise<{ rows: QuestionRow[]; templates: number; errors: string[]; stale: string[] }> {
  void _opts;
  const { templates, errors } = await loadTemplates();
  const rows: QuestionRow[] = [];
  const stale: string[] = [];
  for (const { template: t, sourceHash } of templates) {
    const pool = readPool(t.id);
    if (!pool) continue;
    if (pool.version !== t.version || pool.sourceHash !== sourceHash) { stale.push(t.id); continue; } // never serve outputs of an older generator
    const cache = new Map<number, ReturnType<typeof t.generate>>();
    for (const rec of pool.records) {
      if (!cache.has(rec.seed)) cache.set(rec.seed, t.generate(rec.seed));
      const inst = cache.get(rec.seed);
      const code = inst?.code[rec.lang];
      if (!inst || !code) continue;
      const id = `${t.id}.s${rec.seed}.${rec.lang}`;
      const options: OptionRow[] = [
        { id: "o0", text: rec.answer, isCorrect: true, misconceptionTag: null, whyWrong: null },
        ...rec.wrong.map((w, i) => ({
          id: `o${i + 1}`, text: w.text, isCorrect: false, misconceptionTag: w.tag,
          whyWrong: inst.mutations.find((m) => m.tag === w.tag)?.whyWrong ?? syl.misconceptions.get(w.tag)?.belief ?? "This is the output of a program with a common mistake.",
        })),
      ];
      const explanation = inst.explain(rec.answer, rec.lang);
      // A minimal authored-shape input so shared code paths (display, verifier) work for template rows too.
      const input = QuestionInput.parse({
        id: `${t.id}-s${rec.seed}`.replace(/[^a-z0-9.-]/g, "-"),
        nodeIds: t.nodeIds,
        subconcepts: t.subconcepts,
        type: t.type,
        difficulty: inst.difficulty,
        stem: inst.stem,
        variants: { [rec.lang]: { code, lineTags: inst.lineTags[rec.lang] ?? {} } },
        options: options.map((o) => ({ text: o.text, correct: o.isCorrect, misconception: o.misconceptionTag, whyWrong: o.whyWrong })),
        explanation,
        watchedVars: inst.watchedVars,
        verify: { kind: "output" },
      });
      rows.push({
        id,
        groupId: `${t.id}.s${rec.seed}`,
        nodeIds: t.nodeIds,
        subconceptTags: t.subconcepts,
        type: t.type,
        difficulty: inst.difficulty,
        language: rec.lang,
        stem: inst.stem,
        code,
        options: seededShuffle(options, id),
        explanation,
        watchedVars: inst.watchedVars,
        lineTags: inst.lineTags[rec.lang] ?? {},
        misconceptionTargets: [...new Set(rec.wrong.map((w) => w.tag))],
        source: "template",
        templateId: t.id,
        seed: rec.seed,
        params: inst.params,
        trace: rec.trace ?? null,
        contentHash: hash(JSON.stringify({ code, rec, v: t.version })),
        preVerified: { at: pool.generatedAt, log: [`template ${t.id} v${t.version}: answer and ${rec.wrong.length} mutant outputs verified by execution (3 runs, strict)`] },
        input,
        file: `pool/${t.id}.json`,
      });
    }
  }
  return { rows, templates: templates.length, errors, stale };
}
