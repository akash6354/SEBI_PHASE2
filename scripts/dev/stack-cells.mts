import { loadSyllabus } from "@/lib/content/syllabus";
import { contentStats } from "@/lib/content/stats";
const s = await contentStats(loadSyllabus());
for (const n of s.nodes.filter((x) => x.id.startsWith("ds.stack."))) {
  const empty = n.cells.filter((c) => c.groups === 0).map((c) => `${c.type}:${c.difficulty[0]}`);
  console.log(n.id, "banked", n.banked, "tpl", n.templates, "\n  empty:", empty.join(" "));
}
