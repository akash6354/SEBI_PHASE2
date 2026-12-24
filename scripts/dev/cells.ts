import { loadSyllabus } from "@/lib/content/syllabus";
import { contentStats } from "@/lib/content/stats";
(async () => {
  const s = await contentStats(loadSyllabus());
  for (const id of process.argv.slice(2)) {
    const n = s.nodes.find((x) => x.id === id)!;
    console.log(id, "banked", n.banked, "langs", JSON.stringify(n.codeLangs), "\n  empty:", n.cells.filter((c) => c.groups === 0).map((c) => `${c.type}/${c.difficulty}`).join(" "));
  }
  process.exit(0);
})();
