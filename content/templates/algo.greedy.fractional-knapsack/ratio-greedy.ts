/**
 * Output questions on the fractional knapsack: sort by value/weight (highest first), take whole items while
 * they fit, then the fitting fraction of the next one. The program prints the best value to 2 decimals and how
 * many items were touched. Wrong options are executed mutations: no fraction taken (0/1 thinking), sorting by
 * value, and sorting by lightest weight.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "noFrac" | "byValue" | "byWeight";
type P = { w: number[]; v: number[]; W: number };

function program(lang: Lang, p: P, m: Mut): string {
  const n = p.w.length;
  if (lang === "python") {
    const key = m === "byValue" ? "lambda i: -v[i]" : m === "byWeight" ? "lambda i: w[i]" : "lambda i: -v[i] / w[i]";
    return [
      `w, v, W = [${p.w.join(", ")}], [${p.v.join(", ")}], ${p.W}`,
      "room, total, used = W, 0.0, 0",
      `for i in sorted(range(len(w)), key=${key}):`,
      "    if room == 0:",
      "        break",
      "    used += 1",
      "    if w[i] <= room:",
      "        room -= w[i]",
      "        total += v[i]",
      "    else:",
      ...(m === "noFrac" ? ["        used -= 1"] : ["        total += v[i] * room / w[i]", "        room = 0"]),
      'print(f"{total:.2f} {used}")',
    ].join("\n");
  }
  const java = lang === "java";
  const cmp = m === "byValue" ? "v[y] - v[x]" : m === "byWeight" ? "w[x] - w[y]" : "v[y] * w[x] - v[x] * w[y]";
  const frac = m === "noFrac" ? "used--;" : "total += (double) v[i] * room / w[i]; room = 0;";
  const body = [
    "double total = 0;",
    "int room = W, used = 0;",
    `for (int i : order) { if (room == 0) break; used++; if (w[i] <= room) { room -= w[i]; total += v[i]; } else { ${frac} } }`,
  ];
  const lines = java
    ? [`int[] w = {${p.w.join(", ")}}, v = {${p.v.join(", ")}};`, `int W = ${p.W};`, `Integer[] order = new Integer[${n}];`, `for (int i = 0; i < ${n}; i++) order[i] = i;`, `Arrays.sort(order, (x, y) -> ${cmp});`, ...body, 'System.out.println(String.format("%.2f", total) + " " + used);']
    : [`std::vector<int> w = {${p.w.join(", ")}}, v = {${p.v.join(", ")}};`, `int W = ${p.W};`, `std::vector<int> order(${n});`, `for (int i = 0; i < ${n}; i++) order[i] = i;`, `std::sort(order.begin(), order.end(), [&](int x, int y) { return ${cmp} < 0; });`, ...body, 'std::cout << std::fixed << std::setprecision(2) << total << " " << used << std::endl;'];
  return java ? javaProg(lines, "", "import java.util.Arrays;") : cppProg(lines, "", "#include <algorithm>\n#include <iomanip>\n#include <iostream>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-fractional-knapsack",
  version: "1",
  nodeIds: ["algo.greedy.fractional-knapsack"],
  type: "output",
  subconcepts: ["value-weight-ratio", "take-fraction", "fractional-vs-01"],
  languages: LANGS3,
  seeds: 250, // the distinct-mutant filter keeps only some seeds
  generate(seed) {
    const r = prng(seed + 6091);
    const difficulty = difficultyOf(seed);
    const n = { easy: 3, medium: 3, hard: 4, exam_plus: 4 }[difficulty];
    // weights divide 100, so every fractional take v * room / w has at most 2 decimals
    const w = r.shuffle([2, 4, 5, 10, 20, 25]).slice(0, n);
    const v = Array.from({ length: n }, () => r.int(5, 60));
    const W = Math.floor(w.reduce((a, b) => a + b, 0) * 0.6);
    // every order must be strict: distinct ratios, values and weights
    const ratios = w.map((x, i) => v[i] / x);
    if (new Set(ratios).size < n || new Set(v).size < n || new Set(w).size < n) return null;
    // every order's partial take must be exact to 2 decimals, so all languages print the same rounding-free value
    const orders = [(i: number, j: number) => v[j] * w[i] - v[i] * w[j], (i: number, j: number) => v[j] - v[i], (i: number, j: number) => w[i] - w[j]];
    for (const o of orders) {
      let room = W;
      for (const i of [...Array(n).keys()].sort(o)) {
        if (room === 0) break;
        if (w[i] <= room) room -= w[i];
        else { if ((v[i] * room * 100) % w[i] !== 0) return null; room = 0; }
      }
    }
    const sim = (m: Mut) => {
      const o = m === "byValue" ? orders[1] : m === "byWeight" ? orders[2] : orders[0];
      let room = W, total = 0, used = 0;
      for (const i of [...Array(n).keys()].sort(o)) {
        if (room === 0) break;
        used++;
        if (w[i] <= room) { room -= w[i]; total += v[i]; } else if (m === "noFrac") used--; else { total += (v[i] * room) / w[i]; room = 0; }
      }
      return `${total.toFixed(2)} ${used}`;
    };
    const truth = sim(null);
    if (new Set((["noFrac", "byValue", "byWeight"] as Mut[]).map(sim).filter((o) => o !== truth)).size < 3) return null;
    const p: P = { w, v, W };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["v[i] / w[i]", "value-weight-ratio"], ["v[y] * w[x]", "value-weight-ratio"], ["room / w[i]", "take-fraction"], ["w[i] <= room", "fractional-vs-01"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Fractional knapsack: weights ${w.join(", ")}, values ${v.join(", ")}, capacity ${W}. Items are taken in order of value/weight (highest first), whole while they fit and then a fraction of the next. The program prints the total value (2 decimals) and how many items were used. What is printed?`,
      difficulty,
      watchedVars: ["room", "total"],
      code,
      lineTags,
      mutations: [
        { tag: "knap-fraction-ignored", whyWrong: "This output never takes part of an item. In the fractional knapsack the last item that does not fit is taken partially to fill the remaining room.", code: mut("noFrac") },
        { tag: "knap-sorted-by-value", whyWrong: "This output takes the most valuable items first. A heavy valuable item can be worth less per unit; the greedy order is by value/weight.", code: mut("byValue") },
        { tag: "knap-sorted-by-weight", whyWrong: "This output takes the lightest items first. Light items may carry little value; the greedy order is by value/weight.", code: mut("byWeight") },
      ],
      explain: (answer) => `Ratios: ${w.map((x, i) => `${v[i]}/${x}`).join(", ")}. Taking them highest-ratio first, whole items fill the sack until one does not fit, and that one is taken fractionally. Output: ${answer}`,
    };
  },
};
