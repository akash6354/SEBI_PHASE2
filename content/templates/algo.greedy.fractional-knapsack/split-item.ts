/**
 * Output questions on which item the fractional knapsack splits and how much of it is taken: items in order of
 * value/weight (highest first) are taken whole while they fit; the first one that does not fit is the split item,
 * and room / weight of it is taken. The program prints the order of items by ratio, the split item and the weight
 * taken from it. Wrong options are executed mutations: ranking by weight/value, highest first (least worth per unit first),
 * the split item taken whole when it overflows, and the split taken from the LAST item instead.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "inverseRatio" | "takeWhole" | "splitLast";
type P = { names: string; w: number[]; v: number[]; W: number };

function program(lang: Lang, p: P, m: Mut): string {
  const n = p.w.length;
  if (lang === "python") {
    const key = m === "inverseRatio" ? "lambda i: -w[i] / v[i]" : "lambda i: -v[i] / w[i]";
    return [
      `names, w, v, W = "${p.names}", [${p.w.join(", ")}], [${p.v.join(", ")}], ${p.W}`,
      `order = sorted(range(len(w)), key=${key})`,
      'room, split, part = W, "-", 0',
      ...(m === "splitLast"
        ? ["for i in order[:-1]:", "    if w[i] <= room:", "        room -= w[i]", "last = order[-1]", "if room > 0:", "    split, part = names[last], min(room, w[last])"]
        : ["for i in order:", "    if w[i] <= room:", "        room -= w[i]", "    elif room > 0:", `        split, part = names[i], ${m === "takeWhole" ? "w[i]" : "room"}`, "        break"]),
      'print("".join(names[i] for i in order), split, part)',
    ].join("\n");
  }
  const java = lang === "java";
  const cmp = m === "inverseRatio" ? "w[y] * v[x] - w[x] * v[y]" : "v[y] * w[x] - v[x] * w[y]";
  const body = m === "splitLast"
    ? [`for (int q = 0; q < ${n} - 1; q++) { int i = order[q]; if (w[i] <= room) room -= w[i]; }`, `int last = order[${n} - 1];`, `if (room > 0) { split = names${java ? ".charAt(last)" : "[last]"}; part = room < w[last] ? room : w[last]; }`]
    : [`for (int q = 0; q < ${n}; q++) { int i = order[q]; if (w[i] <= room) room -= w[i]; else if (room > 0) { split = names${java ? ".charAt(i)" : "[i]"}; part = ${m === "takeWhole" ? "w[i]" : "room"}; break; } }`];
  const lines = [
    java ? `int[] w = {${p.w.join(", ")}}, v = {${p.v.join(", ")}};` : `std::vector<int> w = {${p.w.join(", ")}}, v = {${p.v.join(", ")}};`,
    java ? `String names = "${p.names}";` : `std::string names = "${p.names}";`,
    `int room = ${p.W}, part = 0;`,
    "char split = '-';",
    java ? `Integer[] order = new Integer[${n}];` : `std::vector<int> order(${n});`,
    `for (int i = 0; i < ${n}; i++) order[i] = i;`,
    java ? `java.util.Arrays.sort(order, (x, y) -> ${cmp});` : `std::sort(order.begin(), order.end(), [&](int x, int y) { return ${cmp} < 0; });`,
    ...body,
    java ? "StringBuilder s = new StringBuilder();" : "std::string s;",
    `for (int q = 0; q < ${n}; q++) ${java ? "s.append(names.charAt(order[q]));" : "s += names[order[q]];"}`,
    java ? 'System.out.println(s + " " + split + " " + part);' : 'std::cout << s << " " << split << " " << part << std::endl;',
  ];
  return java ? javaProg(lines) : cppProg(lines, "", "#include <algorithm>\n#include <iostream>\n#include <string>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-fractional-split-item",
  version: "1",
  nodeIds: ["algo.greedy.fractional-knapsack"],
  type: "output",
  subconcepts: ["value-weight-ratio", "take-fraction", "fractional-vs-01"],
  languages: LANGS3,
  seeds: 64, // the distinct-mutants filter keeps about two thirds of the seeds
  generate(seed) {
    const r = prng(seed + 8293);
    const difficulty = difficultyOf(seed);
    const n = { easy: 3, medium: 4, hard: 4, exam_plus: 5 }[difficulty];
    const w = Array.from({ length: n }, () => r.int(2, 9)), v = Array.from({ length: n }, () => r.int(5, 40));
    if (new Set(w.map((x, i) => v[i] / x)).size < n) return null;
    const W = Math.floor(w.reduce((a, b) => a + b, 0) * 0.55);
    const names = "ABCDE".slice(0, n);
    const sim = (m: Mut) => {
      const order = [...w.keys()].sort((x, y) => (m === "inverseRatio" ? w[y] * v[x] - w[x] * v[y] : v[y] * w[x] - v[x] * w[y]));
      let room = W, split = "-", part = 0;
      if (m === "splitLast") { for (const i of order.slice(0, -1)) if (w[i] <= room) room -= w[i]; const last = order[n - 1]; if (room > 0) { split = names[last]; part = Math.min(room, w[last]); } }
      else for (const i of order) { if (w[i] <= room) room -= w[i]; else if (room > 0) { split = names[i]; part = m === "takeWhole" ? w[i] : room; break; } }
      return `${order.map((i) => names[i]).join("")} ${split} ${part}`;
    };
    const truth = sim(null);
    if (new Set((["inverseRatio", "takeWhole", "splitLast"] as Mut[]).map(sim).filter((o) => o !== truth)).size < 3) return null;
    const p: P = { names, w, v, W };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["-v[i] / w[i]", "value-weight-ratio"], ["v[y] * w[x]", "value-weight-ratio"], ["part = room", "take-fraction"], ["split, part = names[i], room", "take-fraction"], ["w[i] <= room", "fractional-vs-01"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Fractional knapsack: items ${[...names].map((c, i) => `${c}(w ${w[i]}, v ${v[i]})`).join(", ")}, capacity ${W}. Items are ranked by value/weight (highest first) and taken whole while they fit; the first item that does not fit is split and only the remaining room's worth of its weight is taken. The program prints the ranking, the split item and the weight taken from it. What is printed?`,
      difficulty,
      watchedVars: ["room", "order"],
      code,
      lineTags,
      mutations: [
        { tag: "knap-sorted-by-weight", whyWrong: "This output ranks by weight/value, which puts the LEAST valuable items per kilogram first. The ranking is by value/weight, highest first.", code: mut("inverseRatio") },
        { tag: "knap-fraction-ignored", whyWrong: "This output takes the whole split item, overflowing the knapsack. Only the remaining room's worth of that item fits.", code: mut("takeWhole") },
        { tag: "knap-split-wrong-item", whyWrong: "This output splits the LAST item in the ranking. The split happens at the first item that does not fit; everything after it is left out.", code: mut("splitLast") },
      ],
      explain: (answer) => `Going down the ranking, whole items fill the sack until one is too heavy; that item is cut to the remaining room. Output: ${answer}`,
    };
  },
};
