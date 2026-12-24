import { loadSyllabus } from "@/lib/content/syllabus";
import fs from "node:fs";
const syl: any = loadSyllabus();
for (const id of process.argv.slice(2)) {
  const n = syl.byId.get(id);
  console.log(`\n## ${id} — ${n.title}\n  sub: ${n.subconcepts.join(", ")}\n  langs: ${n.applicableLanguages.join(",")}`);
  const ms = [...syl.misconceptions.values()].filter((m: any) => m.owner === id).map((m: any) => m.id);
  console.log(`  mis: ${ms.join(", ")}`);
  const d = `content/templates/${id}`;
  if (fs.existsSync(d)) for (const f of fs.readdirSync(d)) { const s = fs.readFileSync(`${d}/${f}`, "utf8"); console.log(`  tpl ${f}: ${(s.match(/\/\*\*([\s\S]*?)\*\//)?.[1] ?? "").replace(/\s*\*\s*/g, " ").slice(0, 300)}`); }
}
