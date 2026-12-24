/** npm run content:stats [-- --all] — coverage per node vs the Content Definition of Done and totals vs targets. */
import { loadSyllabus } from "@/lib/content/syllabus";
import { contentStats } from "@/lib/content/stats";

const pad = (s: string | number, n: number) => String(s).padEnd(n).slice(0, n);
const padL = (s: string | number, n: number) => String(s).padStart(n);

async function main() {
  const syl = loadSyllabus();
  const s = await contentStats(syl);
  const all = process.argv.includes("--all");
  const rows = all ? s.nodes : s.nodes.filter((n) => n.banked > 0 || n.lesson || n.templates > 0 || n.flashcards > 0);
  console.log(`\n${pad("node", 34)} ${pad("lesson", 6)} ${padL("banked", 6)} ${padL("theory?", 7)} ${padL("empty", 5)} ${padL("tpl", 3)} ${padL("pool", 5)} ${padL("cards", 5)}  gaps`);
  console.log("-".repeat(120));
  for (const n of rows)
    console.log(`${pad(n.id, 34)} ${pad(n.lesson ? "yes" : n.lessonMissing.includes("all") ? "no" : "part", 6)} ${padL(n.banked, 6)} ${padL(n.pendingTheory, 7)} ${padL(n.emptyCells, 5)} ${padL(n.templates, 3)} ${padL(n.poolInstances, 5)} ${padL(n.flashcards, 5)}  ${n.gaps.join("; ") || "✓ done"}`);
  if (!all) console.log(`… ${s.nodes.length - rows.length} more leaves with no content yet (use --all)`);
  const t = s.totals, T = s.targets, p1 = s.paper1;
  const line = (label: string, have: number, want: number) => console.log(`  ${pad(label, 36)} ${padL(have, 6)} / ${padL(want, 6)}  ${have >= want ? "✓" : `${Math.round((have / want) * 100)}%`}`);
  console.log("\nPaper 2 totals vs targets");
  line("leaf nodes (core + supporting)", t.paper2Leaves, T.paper2Leaves);
  line("leaves meeting the Definition of Done", t.leavesDone, t.paper2Leaves);
  line("Track E leaves meeting the DoD", t.trackEDone, t.trackELeaves);
  line("lessons complete", t.lessons, s.nodes.length);
  line("verified banked questions (groups)", t.banked, T.bankedPerLeaf * T.paper2Leaves);
  line("templates", t.templates, T.templatesPerLeaf * T.paper2Leaves);
  line("verified pool instances", t.pool, T.pool);
  line("coding problems", t.codingProblems, T.codingProblems);
  line("flashcards", t.flashcards, T.flashcardsPerLeaf * t.paper2Leaves);
  console.log(`  theory questions awaiting blind passes: ${t.pendingTheory}`);
  const langs = Object.entries(t.codeByLanguage);
  const maxL = Math.max(1, ...langs.map(([, v]) => v));
  console.log("\nCode questions by language (authored + pool)");
  for (const [l, v] of langs) console.log(`  ${pad(l, 8)} ${padL(v, 6)}  ${"█".repeat(Math.round((v / maxL) * 30))}`);
  console.log(`  topics with a language behind (below half of the best-covered): ${t.nodesLangBehind}`);
  console.log("\nPaper 1 totals vs targets");
  line("essay topics", p1.essayTopics, T.essayTopics);
  line("model essays", p1.modelEssays, T.modelEssays);
  line("précis passages", p1.precis, T.precis);
  line("comprehension passages", p1.comprehension, T.comprehension);
  line("grammar & vocabulary drill items", p1.drills, T.drills);
  line("knowledge cards", p1.knowledgeCards, T.knowledgeCards);
  line("calibration answers", p1.calibration, T.calibrationPerTask * 3);
  console.log("\nFill next (biggest gaps × weightage):");
  for (const n of s.nextUp) console.log(`  · ${n.id} — ${n.gaps.slice(0, 3).join("; ")}`);
}
main().catch((e) => { console.error(e); process.exit(1); });
