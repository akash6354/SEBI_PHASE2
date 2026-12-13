/**
 * npm run grader:calibrate — grades every calibration answer with the AI grader and reports how far its
 * scores deviate from the target scores (SPEC §7.3). Needs GROQ_API_KEY or ANTHROPIC_API_KEY.
 */
import { loadEnglish } from "@/lib/writing/content";
import { gradeWriting } from "@/lib/writing/grade";
import { runChecks } from "@/lib/writing/checks";
import { aiAvailable } from "@/lib/ai";

async function main() {
  const e = loadEnglish();
  if (!aiAvailable()) { console.log(`${e.calibration.length} calibration answers on file. Set GROQ_API_KEY or ANTHROPIC_API_KEY to run the calibration.`); return; }
  const tasks = new Map<string, Record<string, unknown>>([...e.essays, ...e.precis, ...e.comprehension].map((t) => [t.id, t as unknown as Record<string, unknown>]));
  const rows: { id: string; kind: string; target: number; got: number; perCriterion: string }[] = [];
  for (const c of e.calibration) {
    const task = tasks.get(c.taskId);
    const rubric = e.rubrics.find((r) => r.kind === c.kind);
    if (!task || !rubric) { console.warn(`skip ${c.id}: unknown task or rubric`); continue; }
    const checks = runChecks({ kind: c.kind, text: c.answer, source: task.passage as string | undefined, requireTitle: c.kind === "precis" });
    const fb = await gradeWriting({ kind: c.kind, rubric, task, answer: c.answer, checksSummary: checks.notes.join("; ") });
    if (!fb) continue;
    const target = Object.values(c.target).reduce((a, b) => a + b, 0);
    rows.push({ id: c.id, kind: c.kind, target, got: fb.total, perCriterion: fb.criteria.map((x) => `${x.id} ${x.score}/${c.target[x.id] ?? "?"}`).join(", ") });
  }
  console.log("\nid                      kind           target   AI   diff   per criterion (AI/target)");
  for (const r of rows) console.log(`${r.id.padEnd(24)}${r.kind.padEnd(15)}${String(r.target).padStart(6)}${String(r.got).padStart(6)}${(r.got - r.target >= 0 ? "+" : "") + (r.got - r.target).toFixed(1).padStart(6)}   ${r.perCriterion}`);
  for (const kind of ["essay", "precis", "comprehension"]) {
    const k = rows.filter((r) => r.kind === kind);
    if (!k.length) continue;
    const mae = k.reduce((s, r) => s + Math.abs(r.got - r.target), 0) / k.length;
    const bias = k.reduce((s, r) => s + (r.got - r.target), 0) / k.length;
    console.log(`\n${kind}: ${k.length} answers · mean absolute error ${mae.toFixed(2)} marks · bias ${bias >= 0 ? "+" : ""}${bias.toFixed(2)}${k.length < 10 ? `  (target ≥10 calibration answers; have ${k.length})` : ""}`);
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
