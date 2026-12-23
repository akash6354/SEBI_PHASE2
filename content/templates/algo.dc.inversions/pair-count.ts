/**
 * Output questions on counting inversions — pairs i < j with a[i] > a[j] — with the O(n²) double loop (the
 * definition that the merge-sort count must agree with). The program prints the inversion count and the first
 * inversion pair found. Wrong options are executed mutations: >= (equal values counted), adjacent pairs only,
 * and every ordered pair (j also before i).
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "nonStrict" | "adjacent" | "allPairs";
type P = { a: number[] };

function program(lang: Lang, p: P, m: Mut): string {
  const gt = m === "nonStrict" ? ">=" : ">";
  if (lang === "python") {
    const jr = m === "adjacent" ? "range(i + 1, min(i + 2, n))" : m === "allPairs" ? "range(n)" : "range(i + 1, n)";
    return [
      `a = [${p.a.join(", ")}]`,
      "n, inv, first = len(a), 0, None",
      "for i in range(n):",
      `    for j in ${jr}:`,
      `        if a[i] ${gt} a[j]:`,
      "            inv += 1",
      "            if first is None:",
      "                first = (i, j)",
      'print(inv, "first=" + str(first))',
    ].join("\n");
  }
  const java = lang === "java";
  const jr = m === "adjacent" ? "int j = i + 1; j < n && j <= i + 1; j++" : m === "allPairs" ? "int j = 0; j < n; j++" : "int j = i + 1; j < n; j++";
  const lines = [
    java ? `int[] a = {${p.a.join(", ")}};` : `std::vector<int> a = {${p.a.join(", ")}};`,
    `int n = ${p.a.length}, inv = 0, fi = -1, fj = -1;`,
    `for (int i = 0; i < n; i++) for (${jr}) if (a[i] ${gt} a[j]) { inv++; if (fi < 0) { fi = i; fj = j; } }`,
    java ? 'System.out.println(inv + " first=(" + fi + ", " + fj + ")");' : 'std::cout << inv << " first=(" << fi << ", " << fj << ")" << std::endl;',
  ];
  return java ? javaProg(lines) : cppProg(lines, "", "#include <iostream>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-inversion-pairs",
  version: "1",
  nodeIds: ["algo.dc.inversions"],
  type: "output",
  subconcepts: ["inversion-definition", "inversions-brute-force"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 6823);
    const difficulty = difficultyOf(seed);
    const n = { easy: 5, medium: 6, hard: 7, exam_plus: 8 }[difficulty];
    const a = Array.from({ length: n }, () => r.int(1, 9));
    if (new Set(a).size === n) a[r.int(1, n - 1)] = a[0]; // a repeated value makes >= matter
    if (a[0] <= a[1]) [a[0], a[1]] = [a[1] + (a[0] === a[1] ? 1 : 0), a[0]]; // the first pair is an inversion
    const p: P = { a };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["a[i] > a[j]", "inversion-definition"], ["range(i + 1, n)", "inversions-brute-force"], ["int j = i + 1", "inversions-brute-force"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `a = [${a.join(", ")}]. An inversion is a pair of positions i < j with a[i] > a[j]. The program counts them with a double loop and prints the count and the first pair (i, j) it finds. What is printed?`,
      difficulty,
      watchedVars: ["i", "j", "inv"],
      code,
      lineTags,
      mutations: [
        { tag: "inversion-miscount", whyWrong: "This count also includes pairs of EQUAL values. An inversion needs a[i] > a[j], strictly.", code: mut("nonStrict") },
        { tag: "inversion-adjacent-only", whyWrong: "This count looks only at neighbouring pairs. Any i < j counts, however far apart.", code: mut("adjacent") },
        { tag: "inversion-order-ignored", whyWrong: "This count lets j run before i as well, so it counts every pair with different values in either direction. Only i < j counts.", code: mut("allPairs") },
      ],
      explain: (answer) => `For each i, count the later positions j holding a smaller value. Output: ${answer}`,
    };
  },
};
