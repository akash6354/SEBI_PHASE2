/**
 * Output questions on filtering and aggregating JSON records (orders with id, city, cat, amt): keep orders with
 * amt >= T, total the kept amounts per city in first-appearance order (Python dict / Java LinkedHashMap), and
 * count the distinct categories among the kept orders. Python parses the JSON text with json.loads; Java uses
 * the parsed array as records (Java SE has no built-in JSON parser), as in the lesson's worked examples.
 * Wrong options are executed mutations (each checked to differ): a strict > filter, overwriting instead of
 * accumulating, alphabetical group order, counting orders instead of summing, and counting distinct ids.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Order = { id: number; city: string; cat: string; amt: number };
type P = { orders: Order[]; t: number };
type Mut = null | "strict" | "overwrite" | "alpha" | "count" | "distinctId";
const MUTS: Mut[] = ["strict", "overwrite", "alpha", "count", "distinctId"];

function simulate(p: P, mut: Mut): string {
  const kept = p.orders.filter((o) => (mut === "strict" ? o.amt > p.t : o.amt >= p.t));
  const tot = new Map<string, number>();
  for (const o of kept) tot.set(o.city, mut === "overwrite" ? o.amt : (tot.get(o.city) ?? 0) + (mut === "count" ? 1 : o.amt));
  let entries = [...tot.entries()];
  if (mut === "alpha") entries = entries.sort((a, b) => (a[0] < b[0] ? -1 : 1));
  const distinct = new Set(kept.map((o) => (mut === "distinctId" ? String(o.id) : o.cat))).size;
  return entries.map(([c, v]) => `${c}=${v}`).join(" ") + ` distinct=${distinct}`;
}

function java(p: P, mut: Mut): string {
  const cond = mut === "strict" ? `o.amt > ${p.t}` : `o.amt >= ${p.t}`;
  const agg = mut === "overwrite" ? "totals.put(o.city, o.amt);" : mut === "count" ? "totals.merge(o.city, 1, Integer::sum);" : "totals.merge(o.city, o.amt, Integer::sum);";
  return [
    "import java.util.*;",
    "",
    "public class Main {",
    "    static class Order {",
    "        int id; String city, cat; int amt;",
    "        Order(int id, String city, String cat, int amt) { this.id = id; this.city = city; this.cat = cat; this.amt = amt; }",
    "    }",
    "    public static void main(String[] args) {",
    "        // the parsed JSON array of orders",
    "        List<Order> orders = List.of(",
    p.orders.map((o) => `            new Order(${o.id}, "${o.city}", "${o.cat}", ${o.amt})`).join(",\n") + ");",
    `        Map<String, Integer> totals = new ${mut === "alpha" ? "TreeMap" : "LinkedHashMap"}<>();`,
    "        Set<String> cats = new HashSet<>();",
    "        for (Order o : orders) {",
    `            if (${cond}) {`,
    `                ${agg}`,
    `                cats.add(${mut === "distinctId" ? "String.valueOf(o.id)" : "o.cat"});`,
    "            }",
    "        }",
    "        StringBuilder s = new StringBuilder();",
    "        for (Map.Entry<String, Integer> e : totals.entrySet()) s.append(e.getKey()).append('=').append(e.getValue()).append(' ');",
    '        s.append("distinct=").append(cats.size());',
    "        System.out.println(s);",
    "    }",
    "}",
  ].join("\n");
}

function python(p: P, mut: Mut): string {
  const json = JSON.stringify(p.orders.map((o) => ({ id: o.id, city: o.city, cat: o.cat, amt: o.amt }))).replace(/,"/g, ', "').replace(/":/g, '": ').replace(/},\{/g, "}, {");
  const cond = mut === "strict" ? `o["amt"] > ${p.t}` : `o["amt"] >= ${p.t}`;
  const agg = mut === "overwrite" ? 'totals[o["city"]] = o["amt"]' : mut === "count" ? 'totals[o["city"]] = totals.get(o["city"], 0) + 1' : 'totals[o["city"]] = totals.get(o["city"], 0) + o["amt"]';
  return [
    "import json",
    "",
    `orders = json.loads('${json}')`,
    "totals, cats = {}, set()",
    "for o in orders:",
    `    if ${cond}:`,
    `        ${agg}`,
    `        cats.add(${mut === "distinctId" ? 'o["id"]' : 'o["cat"]'})`,
    `items = ${mut === "alpha" ? "sorted(totals.items())" : "totals.items()"}`,
    'print(*[f"{c}={v}" for c, v in items], f"distinct={len(cats)}")',
  ].join("\n");
}

function program(lang: Lang, p: P, mut: Mut): string {
  return lang === "python" ? python(p, mut) : java(p, mut);
}

const LANGS: Lang[] = ["python", "java"];
const CITIES = ["Pune", "Delhi", "Mumbai", "Chennai", "Kolkata", "Jaipur"];
const CATS = ["books", "toys", "food", "tech"];

export const template: Template = {
  id: "tpl-json-filter-group",
  version: "1",
  nodeIds: ["ds.json.filter-aggregate"],
  type: "output",
  subconcepts: ["json-filter", "json-group-aggregate", "json-count-distinct"],
  languages: LANGS,
  seeds: 200,
  generate(seed) {
    const r = prng(seed + 8282);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const n = { easy: 5, medium: 6, hard: 7, exam_plus: 8 }[difficulty];
    const cities = r.shuffle(CITIES).slice(0, { easy: 2, medium: 3, hard: 3, exam_plus: 4 }[difficulty]);
    const t = 50 * r.int(3, 6);
    const orders: Order[] = Array.from({ length: n }, (_, i) => ({ id: i + 1, city: r.pick(cities), cat: r.pick(CATS), amt: 50 * r.int(1, 9) }));
    orders[r.int(0, n - 1)].amt = t; // one order sits exactly on the boundary
    const p: P = { orders, t };
    const right = simulate(p, null);
    const outs = new Set([right]);
    for (const m of MUTS) { const o = simulate(p, m); if (o === right) return null; outs.add(o); }
    if (outs.size < 6) return null;
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [[`>= ${t}`, "json-filter"], ["merge(o.city", "json-group-aggregate"], ["totals.get(", "json-group-aggregate"], ["cats.add", "json-count-distinct"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, p, mm)]));
    const rows = orders.map((o) => `(${o.id}, ${o.city}, ${o.cat}, ${o.amt})`).join(", ");
    return {
      params: p,
      stem: `The orders JSON is an array of objects with id, city, cat and amt: ${rows}. The program keeps orders with amt ≥ ${t}, totals their amounts per city (in first-appearance order) and counts the distinct categories among them. What is printed?`,
      difficulty,
      watchedVars: ["totals", "cats"],
      code,
      lineTags,
      mutations: [
        { tag: "json-filter-boundary", whyWrong: `This output drops the order whose amt is exactly ${t}. The condition is ≥, so the boundary record is kept.`, code: mut("strict") },
        { tag: "json-overwrite-not-accumulate", whyWrong: "This output keeps only the last amount seen for each city. The total must add each kept amount to the running value.", code: mut("overwrite") },
        { tag: "json-dict-order-wrong", whyWrong: "This output lists cities alphabetically. A Python dict and a Java LinkedHashMap keep first-insertion order.", code: mut("alpha") },
        { tag: "json-sum-vs-count", whyWrong: "This output counts orders per city instead of adding their amounts.", code: mut("count") },
        { tag: "json-count-distinct-wrong", whyWrong: "This output counts distinct ids, which is just the number of kept orders. The question counts distinct categories.", code: mut("distinctId") },
      ],
      explain: (answer) => `Keep orders with amt ≥ ${t} (including any exactly ${t}), add each kept amount to its city's total in first-appearance order, and collect their categories in a set. Output: ${answer}`,
    };
  },
};
