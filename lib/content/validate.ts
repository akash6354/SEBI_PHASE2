/** Cross-reference checks that Zod alone cannot do: every item maps to real syllabus nodes and tags. */
import type { Syllabus } from "./syllabus";
import type { QuestionRow } from "./questions";

export function validateQuestionRefs(rows: QuestionRow[], syl: Syllabus): string[] {
  const errors: string[] = [];
  const allSubconcepts = new Set(syl.nodes.flatMap((n) => n.subconcepts));
  const seenGroups = new Set<string>();
  for (const r of rows) {
    const where = `${r.file} ${r.groupId}`;
    const first = !seenGroups.has(r.groupId);
    seenGroups.add(r.groupId);
    for (const n of r.nodeIds) {
      const node = syl.byId.get(n);
      if (!node) { if (first) errors.push(`${where}: unknown node ${n}`); continue; }
      if (!node.isLeaf && first) errors.push(`${where}: node ${n} is not a leaf`);
      if (first && !node.applicableQuestionTypes.includes(r.type) && r.type !== "coding")
        errors.push(`${where}: type ${r.type} is not applicable to ${n} (${node.applicableQuestionTypes.join(", ")})`);
      if (r.language && node.applicableLanguages.length && !node.applicableLanguages.includes(r.language) && r.nodeIds.length === 1)
        errors.push(`${where}: language ${r.language} not applicable to ${n}`);
    }
    if (!first) continue;
    const nodeSubs = new Set(r.nodeIds.flatMap((n) => syl.byId.get(n)?.subconcepts ?? []));
    const own = r.subconceptTags.filter((t) => nodeSubs.has(t));
    if (own.length === 0) errors.push(`${where}: none of its subconcepts (${r.subconceptTags.join(", ")}) belong to ${r.nodeIds.join(", ")}`);
    for (const t of r.subconceptTags) if (!allSubconcepts.has(t)) errors.push(`${where}: unknown subconcept ${t}`);
    for (const o of r.options) if (o.misconceptionTag && !syl.misconceptions.has(o.misconceptionTag)) errors.push(`${where}: unknown misconception ${o.misconceptionTag}`);
  }
  for (const r of rows) for (const [line, tag] of Object.entries(r.lineTags)) {
    if (!allSubconcepts.has(tag)) errors.push(`${r.file} ${r.id}: lineTags[${line}] unknown subconcept ${tag}`);
    const lines = (r.code ?? "").split("\n").length;
    if (Number(line) > lines) errors.push(`${r.file} ${r.id}: lineTags[${line}] beyond the ${lines}-line program`);
  }
  return errors;
}
