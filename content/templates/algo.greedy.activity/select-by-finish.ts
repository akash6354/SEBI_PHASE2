/**
 * Output questions on activity selection: sort by finish time, then take every activity whose start is >= the
 * finish of the last one taken. The program prints the labels taken and how many.
 * Wrong options are executed mutations: sorting by start time, treating an activity that starts exactly when
 * the previous one ends as overlapping (> instead of >=), and stopping at the first clash instead of skipping it.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "byStart" | "strict" | "stop" | "shortest";
type P = { s: number[]; f: number[]; labels: string };

function program(lang: Lang, p: P, m: Mut): string {
  const key = m === "byStart" ? "s" : "f";
  const pyKey = m === "shortest" ? "f[i] - s[i]" : `${key}[i]`;
  const cKey = (x: string) => (m === "shortest" ? `(f[${x}] - s[${x}])` : `${key}[${x}]`);
  const cmp = m === "strict" ? ">" : ">=";
  if (lang === "python") {
    return [
      `s, f, labels = [${p.s.join(", ")}], [${p.f.join(", ")}], "${p.labels}"`,
      `order = sorted(range(len(s)), key=lambda i: ${pyKey})`,
      "taken, last = [], -1",
      "for i in order:",
      `    if s[i] ${cmp} last:`,
      "        taken.append(labels[i])",
      "        last = f[i]",
      ...(m === "stop" ? ["    else:", "        break"] : []),
      'print("".join(taken), len(taken))',
    ].join("\n");
  }
  const java = lang === "java";
  const n = p.s.length;
  const lines = java
    ? [
      `int[] s = {${p.s.join(", ")}}, f = {${p.f.join(", ")}};`,
      `String labels = "${p.labels}";`,
      `Integer[] order = new Integer[${n}];`,
      `for (int i = 0; i < ${n}; i++) order[i] = i;`,
      `Arrays.sort(order, (x, y) -> Integer.compare(${cKey("x")}, ${cKey("y")}));`,
      "StringBuilder taken = new StringBuilder();",
      "int last = -1;",
      `for (int i : order) { if (s[i] ${cmp} last) { taken.append(labels.charAt(i)); last = f[i]; }${m === "stop" ? " else break;" : ""} }`,
      'System.out.println(taken + " " + taken.length());',
    ]
    : [
      `std::vector<int> s = {${p.s.join(", ")}}, f = {${p.f.join(", ")}};`,
      `std::string labels = "${p.labels}";`,
      `std::vector<int> order(${n});`,
      `for (int i = 0; i < ${n}; i++) order[i] = i;`,
      `std::stable_sort(order.begin(), order.end(), [&](int x, int y) { return ${cKey("x")} < ${cKey("y")}; });`,
      "std::string taken;",
      "int last = -1;",
      `for (int i : order) { if (s[i] ${cmp} last) { taken += labels[i]; last = f[i]; }${m === "stop" ? " else break;" : ""} }`,
      'std::cout << taken << " " << taken.size() << std::endl;',
    ];
  return java ? javaProg(lines, "", "import java.util.Arrays;") : cppProg(lines, "", "#include <algorithm>\n#include <iostream>\n#include <string>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-activity-select",
  version: "1",
  nodeIds: ["algo.greedy.activity"],
  type: "output",
  subconcepts: ["sort-by-finish", "activity-compatibility", "activity-wrong-criteria"],
  languages: LANGS3,
  seeds: 64, // the three-distinct-mutants filter rejects some seeds
  generate(seed) {
    const r = prng(seed + 1021);
    const difficulty = difficultyOf(seed);
    const n = { easy: 5, medium: 6, hard: 7, exam_plus: 8 }[difficulty];
    const s: number[] = [], f: number[] = [];
    const usedS = new Set<number>(), usedF = new Set<number>();
    for (let i = 0; i < n; i++) {
      let a = 0, b = 0;
      for (let t = 0; t < 30; t++) { a = r.int(0, 14); b = a + r.int(1, 6); if (!usedS.has(a) && !usedF.has(b)) break; }
      if (usedS.has(a) || usedF.has(b)) return null; // distinct starts and finishes keep both sort orders unambiguous
      usedS.add(a); usedF.add(b); s.push(a); f.push(b);
    }
    if (!s.some((x) => usedF.has(x))) return null; // some activity starts exactly when another finishes
    const labels = "ABCDEFGH".slice(0, n);
    const sim = (m: Mut) => {
      const k = (i: number) => (m === "byStart" ? s[i] : m === "shortest" ? f[i] - s[i] : f[i]);
      const order = [...s.keys()].sort((x, y) => k(x) - k(y) || x - y);
      let last = -1, out = "";
      for (const i of order) { if (m === "strict" ? s[i] > last : s[i] >= last) { out += labels[i]; last = f[i]; } else if (m === "stop") break; }
      return out;
    };
    const truth = sim(null);
    if (new Set((["byStart", "strict", "stop", "shortest"] as Mut[]).map(sim).filter((o) => o !== truth)).size < 3) return null;
    const p: P = { s, f, labels };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["f[i]", "sort-by-finish"], ["f[x]", "sort-by-finish"], [">= last", "activity-compatibility"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Activities ${[...labels].map((c, i) => `${c}[${s[i]}, ${f[i]})`).join(", ")}. Greedy selection sorts by finish time and takes an activity when its start is at least the finish of the last one taken. The program prints the labels taken and how many. What is printed?`,
      difficulty,
      watchedVars: ["last", "taken"],
      code,
      lineTags,
      mutations: [
        { tag: "activity-wrong-sort", whyWrong: "This output sorts by start time. Taking the earliest-starting activity can block several short ones; sorting by finish time is what makes greedy optimal.", code: mut("byStart") },
        { tag: "activity-overlap", whyWrong: "This output rejects an activity that starts exactly when the previous one finishes. Intervals [s, f) that only touch do not overlap, so the test is s >= last.", code: mut("strict") },
        { tag: "activity-shortest-first", whyWrong: "This output takes the shortest activities first. A short activity can still straddle two others; ordering by finish time is what guarantees the most activities.", code: mut("shortest") },
        { tag: "activity-stop-early", whyWrong: "This output stops at the first activity that clashes. A clashing activity is just skipped; later ones may still fit.", code: mut("stop") },
      ],
      explain: (answer) => `In finish order, each activity is taken if it starts no earlier than the last finish. Output: ${answer}`,
    };
  },
};
