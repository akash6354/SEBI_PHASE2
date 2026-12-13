/** Generates one instance per new template and runs the answer program in Piston (dev smoke test). */
import { loadTemplates } from "@/lib/templates/pool";
import { run } from "@/lib/runner/piston";
const ids = process.argv.slice(2);
const { templates, errors } = await loadTemplates();
if (errors.length) console.log("ERRORS", errors);
for (const t of templates.filter((x) => ids.includes(x.template.id))) {
  let seed = 0, inst = null;
  while (!inst && seed < 50) inst = t.template.generate(seed++);
  if (!inst) { console.log(t.template.id, "no instance"); continue; }
  for (const l of t.template.languages) {
    const code = inst.answerCode?.[l] ?? inst.code[l]!;
    const r = await run({ lang: l, code, strict: true });
    const muts = await Promise.all(inst.mutations.map(async (m) => (m.code[l] ? (await run({ lang: l, code: m.code[l]!, strict: true })) : null)));
    console.log(t.template.id, l, r.outcome, JSON.stringify(r.stdout.trim()), r.warnings[0] ?? "", "| mutants:", muts.map((m) => (m ? `${m.outcome}:${m.stdout.trim().slice(0, 20)}${m.warnings.length ? "(W)" : ""}` : "-")).join(" ; "));
  }
}
