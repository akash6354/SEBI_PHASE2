/**
 * Output questions on one Hoare partition with pivot = a[lo]: i starts at lo − 1 and j at hi + 1; repeatedly move i
 * right while a[i] < pivot and j left while a[j] > pivot; if i >= j return j, else swap. The program prints the
 * array after partitioning and the returned split index j (left part lo..j, right part j+1..hi — the pivot need not
 * be at j). Wrong options are executed mutations: returning i, a Lomuto partition (pivot = last element) instead,
 * and the modelled belief that partitioning sorts each side.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg, literal } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "returnI" | "lomuto";
type P = { a: number[] };

function program(lang: Lang, p: P, m: Mut): string {
  const n = p.a.length;
  if (lang === "python") {
    const part = m === "lomuto"
      ? ["def part(lo, hi):", "    pv, i = a[hi], lo - 1", "    for j in range(lo, hi):", "        if a[j] <= pv:", "            i += 1", "            a[i], a[j] = a[j], a[i]", "    a[i + 1], a[hi] = a[hi], a[i + 1]", "    return i + 1"]
      : ["def part(lo, hi):", "    pv, i, j = a[lo], lo - 1, hi + 1", "    while True:", "        i += 1", "        while a[i] < pv:", "            i += 1", "        j -= 1", "        while a[j] > pv:", "            j -= 1", "        if i >= j:", `            return ${m === "returnI" ? "i" : "j"}`, "        a[i], a[j] = a[j], a[i]"];
    return [`a = [${p.a.join(", ")}]`, ...part, `s = part(0, ${n - 1})`, 'print(" ".join(map(str, a)), "split=" + str(s))'].join("\n");
  }
  const java = lang === "java";
  const st = java ? "    static " : "";
  const ind = java ? "    " : "";
  const part = m === "lomuto"
    ? [`${st}int part(int lo, int hi) {`, `${ind}    int pv = a[hi], i = lo - 1;`, `${ind}    for (int j = lo; j < hi; j++) if (a[j] <= pv) { i++; int t = a[i]; a[i] = a[j]; a[j] = t; }`, `${ind}    int t = a[i + 1]; a[i + 1] = a[hi]; a[hi] = t;`, `${ind}    return i + 1;`, `${ind}}`]
    : [`${st}int part(int lo, int hi) {`, `${ind}    int pv = a[lo], i = lo - 1, j = hi + 1;`, `${ind}    while (true) {`, `${ind}        do { i++; } while (a[i] < pv);`, `${ind}        do { j--; } while (a[j] > pv);`, `${ind}        if (i >= j) return ${m === "returnI" ? "i" : "j"};`, `${ind}        int t = a[i]; a[i] = a[j]; a[j] = t;`, `${ind}    }`, `${ind}}`];
  const helper = [java ? `    static int[] a = {${p.a.join(", ")}};` : `int a[] = {${p.a.join(", ")}};`, ...part].join("\n");
  const lines = [
    `int s = part(0, ${n - 1});`,
    java ? "StringBuilder out = new StringBuilder();" : "std::string out;",
    `for (int x : a) ${java ? "out.append(x).append(' ');" : "out += std::to_string(x) + ' ';"}`,
    java ? 'System.out.println(out + "split=" + s);' : 'std::cout << out << "split=" << s << std::endl;',
  ];
  return java ? javaProg(lines, helper) : cppProg(lines, helper, "#include <iostream>\n#include <string>");
}

export const template: Template = {
  id: "tpl-hoare-partition",
  version: "1",
  nodeIds: ["algo.sort.quick"],
  type: "output",
  subconcepts: ["hoare-partition", "partition-boundary", "quick-array-after-partition"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 2741);
    const difficulty = difficultyOf(seed);
    const n = { easy: 6, medium: 7, hard: 8, exam_plus: 9 }[difficulty];
    const a = Array.from({ length: n }, () => r.int(1, 9));
    const p: P = { a };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["pv, i, j = a[lo]", "hoare-partition"], ["int pv = a[lo]", "hoare-partition"], ["return j", "partition-boundary"], ["if i >= j", "quick-array-after-partition"], ["if (i >= j)", "quick-array-after-partition"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    const sorted = [...a].sort((x, y) => x - y);
    return {
      params: p,
      stem: `Hoare partition of [${a.join(", ")}] with pivot a[0] = ${a[0]}: i moves right past elements < pivot, j moves left past elements > pivot, they swap, and when i >= j the function returns j. The program prints the array afterwards and the returned split index. What is printed?`,
      difficulty,
      watchedVars: ["i", "j", "pv"],
      code,
      lineTags,
      mutations: [
        { tag: "hoare-returns-pivot-index", whyWrong: "This output returns i. Hoare's scheme returns j: everything in lo..j is <= pivot and everything after j is >= pivot (the pivot itself need not sit at j).", code: mut("returnI") },
        { tag: "lomuto-hoare-confused", whyWrong: "This output runs a Lomuto partition (pivot = last element, pivot swapped into place). Hoare's scheme uses a[lo] as the pivot and two pointers moving towards each other.", code: mut("lomuto") },
        { tag: "partition-sorts-sides", whyWrong: "This output is the sorted array. One partition only separates small from large elements; each side stays unsorted until it is partitioned recursively.", code: Object.fromEntries(LANGS3.map((l) => [l, literal(l, `${sorted.join(" ")} split=${sorted.lastIndexOf(a[0])}`)])) },
      ],
      explain: (answer) => `The scans stop at elements on the wrong side, swap them, and continue until the pointers cross; j marks the end of the left part. Output: ${answer}`,
    };
  },
};
