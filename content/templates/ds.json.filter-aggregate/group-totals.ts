/**
 * Data-analysis questions on filtering and grouping JSON records: records (city, amount) are kept when
 * amount >= T, and amounts are summed per city. The program prints city=total in sorted order. Wrong options are
 * executed mutations: a strict > filter, the total overwritten instead of accumulated, and records counted
 * instead of summed.
 */
import { programTemplate, q } from "@/lib/templates/kit";

type P = { text: string; T: number };

function program(_lang: string, p: P, mut: string | null): string {
  const cond = mut === "strict" ? `r["amount"] > ${p.T}` : `r["amount"] >= ${p.T}`;
  const upd = mut === "overwrite" ? 'totals[r["city"]] = r["amount"]' : mut === "count" ? 'totals[r["city"]] = totals.get(r["city"], 0) + 1' : 'totals[r["city"]] = totals.get(r["city"], 0) + r["amount"]';
  return [
    "import json",
    "",
    `records = json.loads(${q(p.text)})`,
    "totals = {}",
    "for r in records:",
    `    if ${cond}:`,
    `        ${upd}`,
    'print(" ".join(c + "=" + str(totals[c]) for c in sorted(totals)))',
  ].join("\n");
}

export const template = programTemplate<P>({
  id: "tpl-json-group-totals",
  nodeIds: ["ds.json.filter-aggregate"],
  type: "data_analysis",
  subconcepts: ["json-filter", "json-group-aggregate"],
  languages: ["python"],
  salt: 6343,
  build(r, difficulty) {
    const n = { easy: 5, medium: 6, hard: 7, exam_plus: 8 }[difficulty];
    const cities = r.shuffle(["Pune", "Agra", "Delhi", "Goa", "Kochi"]).slice(0, 3);
    const T = 10 * r.int(2, 6);
    const recs = Array.from({ length: n }, () => ({ city: r.pick(cities), amount: 5 * r.int(1, 16) }));
    recs[r.int(0, n - 1)].amount = T;
    const counts = new Map<string, number>();
    for (const x of recs) if (x.amount >= T) counts.set(x.city, (counts.get(x.city) ?? 0) + 1);
    if (![...counts.values()].some((c) => c >= 2)) return null;
    return { text: JSON.stringify(recs), T };
  },
  program,
  stem: (p) => `records = ${p.text}. The program keeps records with amount >= ${p.T}, sums the amounts per city and prints city=total in alphabetical order. What is printed?`,
  watchedVars: ["totals"],
  lineTags: [['if r["amount"]', "json-filter"], ["totals.get(", "json-group-aggregate"]],
  mutations: (p) => [
    { mut: "strict", tag: "json-filter-boundary", whyWrong: `This output drops records whose amount is exactly ${p.T}. The condition is >=, so they are kept.` },
    { mut: "overwrite", tag: "json-overwrite-not-accumulate", whyWrong: "This output stores only the last amount per city. Each matching record must be ADDED to the city's running total." },
    { mut: "count", tag: "json-sum-vs-count", whyWrong: "This output counts the matching records. The question asks for the sum of their amounts." },
  ],
  explain: (p, answer) => `Filter with amount >= ${p.T} (the boundary value is kept), then accumulate with totals.get(city, 0) + amount. Output: ${answer}`,
});
