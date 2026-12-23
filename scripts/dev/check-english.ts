/** npx tsx scripts/dev/check-english.ts: validates Paper 1 content files and prints counts (no database needed). */
import { loadEnglish } from "@/lib/writing/content";
import { loadSyllabus } from "@/lib/content/syllabus";

const e = loadEnglish();
const syl = loadSyllabus();
const errors = [...e.errors];
const seen = new Set<string>();
const all = [...e.essays, ...e.precis, ...e.comprehension, ...e.drills, ...e.calibration, ...e.knowledge];
for (const x of all) { if (seen.has(x.id)) errors.push(`duplicate id ${x.id}`); seen.add(x.id); }
const leaf = (n: string, id: string) => { if (!syl.byId.get(n)?.isLeaf) errors.push(`${id}: unknown leaf ${n}`); };
for (const t of [...e.essays, ...e.precis, ...e.comprehension]) for (const n of t.nodeIds) leaf(n, t.id);
for (const d of e.drills) {
  leaf(d.nodeId, d.id);
  if (d.options) {
    if (!d.options.includes(d.answer)) errors.push(`${d.id}: answer is not one of the options`);
    if (new Set(d.options).size !== d.options.length) errors.push(`${d.id}: repeated option`);
  }
}
const tasks = new Set([...e.essays, ...e.precis, ...e.comprehension].map((t) => t.id));
for (const c of e.calibration) if (!tasks.has(c.taskId)) errors.push(`${c.id}: unknown task ${c.taskId}`);
for (const c of e.calibration) {
  if (c.kind === "comprehension") {
    const t = e.comprehension.find((x) => x.id === c.taskId);
    t?.questions.forEach((q, i) => { const s = c.target[`q${i + 1}`]; if (s === undefined || s > q.marks) errors.push(`${c.id}: bad target q${i + 1}`); });
  } else {
    const r = e.rubrics.find((x) => x.kind === c.kind)!;
    for (const cr of r.criteria) { const s = c.target[cr.id]; if (s === undefined || s > cr.max) errors.push(`${c.id}: bad target ${cr.id}`); }
  }
}
const cal = (k: string) => e.calibration.filter((c) => c.kind === k).length;
console.log(`essays ${e.essays.length} · précis ${e.precis.length} · comprehension ${e.comprehension.length} · drills ${e.drills.length} · knowledge ${e.knowledge.length} (needs review ${e.knowledge.filter((k) => k.needsReview).length}) · calibration essay ${cal("essay")} précis ${cal("precis")} comprehension ${cal("comprehension")}`);
if (errors.length) { console.log(errors.join("\n")); process.exit(1); }
console.log("✓ no errors");
