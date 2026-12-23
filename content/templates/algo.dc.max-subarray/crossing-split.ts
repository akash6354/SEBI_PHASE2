/**
 * Output questions on the divide-and-conquer maximum subarray: best(lo, hi) splits at mid and returns the largest
 * of the left answer, the right answer and the best CROSSING sum (best suffix of the left half + best prefix of
 * the right half, each containing at least the elements next to mid). The program prints the top-level left,
 * right and crossing values and the answer. Wrong options are executed mutations: the crossing case forgotten,
 * the crossing sum built from the left suffix only, and the crossing candidate taken as the whole range's sum.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "noCross" | "leftOnly" | "wholeRange";
type P = { a: number[] };

function program(lang: Lang, p: P, m: Mut): string {
  const base = "a[lo]";
  const crossR = m === "leftOnly" ? "0" : "rs";
  if (lang === "python") {
    return [
      `a = [${p.a.join(", ")}]`,
      "top = {}",
      "def best(lo, hi):",
      "    if lo == hi:",
      `        return ${base}`,
      "    mid = (lo + hi) // 2",
      "    L, R = best(lo, mid), best(mid + 1, hi)",
      "    s, ls = 0, -10**9",
      "    for i in range(mid, lo - 1, -1):",
      "        s += a[i]",
      "        ls = max(ls, s)",
      "    s, rs = 0, -10**9",
      "    for i in range(mid + 1, hi + 1):",
      "        s += a[i]",
      "        rs = max(rs, s)",
      m === "wholeRange" ? "    C = sum(a[lo:hi + 1])" : `    C = ls + ${crossR}`,
      "    if lo == 0 and hi == len(a) - 1:",
      '        top.update(L=L, R=R, C=C)',
      `    return ${m === "noCross" ? "max(L, R)" : "max(L, R, C)"}`,
      "ans = best(0, len(a) - 1)",
      'print(f"left={top[\'L\']} right={top[\'R\']} cross={top[\'C\']} best={ans}")',
    ].join("\n");
  }
  const java = lang === "java";
  const mx = java ? "Math.max" : "std::max";
  const n = p.a.length;
  const helper = [
    java ? `    static int[] a = {${p.a.join(", ")}};` : `int a[] = {${p.a.join(", ")}};`,
    `${java ? "    static " : ""}int TL = 0, TR = 0, TC = 0;`,
    `${java ? "    static " : ""}int best(int lo, int hi) {`,
    `        if (lo == hi) return ${base.replace("max", mx)};`,
    "        int mid = (lo + hi) / 2;",
    "        int L = best(lo, mid), R = best(mid + 1, hi);",
    "        int s = 0, ls = -1000000000, rs = -1000000000;",
    `        for (int i = mid; i >= lo; i--) { s += a[i]; ls = ${mx}(ls, s); }`,
    "        s = 0;",
    `        for (int i = mid + 1; i <= hi; i++) { s += a[i]; rs = ${mx}(rs, s); }`,
    m === "wholeRange" ? "        int C = 0; for (int i = lo; i <= hi; i++) C += a[i];" : `        int C = ls + ${crossR};`,
    `        if (lo == 0 && hi == ${n - 1}) { TL = L; TR = R; TC = C; }`,
    `        return ${m === "noCross" ? `${mx}(L, R)` : `${mx}(${mx}(L, R), C)`};`,
    "    }",
  ].join("\n");
  const lines = [`int ans = best(0, ${n - 1});`, java ? 'System.out.println("left=" + TL + " right=" + TR + " cross=" + TC + " best=" + ans);' : 'std::cout << "left=" << TL << " right=" << TR << " cross=" << TC << " best=" << ans << std::endl;'];
  return java ? javaProg(lines, helper) : cppProg(lines, helper, "#include <algorithm>\n#include <iostream>");
}

export const template: Template = {
  id: "tpl-max-sub-crossing",
  version: "1",
  nodeIds: ["algo.dc.max-subarray"],
  type: "output",
  subconcepts: ["max-crossing-sum", "max-subarray-dc"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 2251);
    const difficulty = difficultyOf(seed);
    const n = { easy: 4, medium: 6, hard: 7, exam_plus: 8 }[difficulty];
    const a = Array.from({ length: n }, () => r.int(-9, 9));
    // the best subarray should cross the middle so the crossing case decides the answer
    const mid = Math.floor((n - 1) / 2);
    a[mid] = r.int(3, 9); a[mid + 1] = r.int(3, 9);
    if (!a.some((x) => x < 0)) return null;
    const p: P = { a };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["C = ls +", "max-crossing-sum"], ["int C = ls", "max-crossing-sum"], ["best(lo, mid)", "max-subarray-dc"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, mm)]));
    return {
      params: p,
      stem: `Divide-and-conquer maximum subarray on [${a.join(", ")}]: best(lo, hi) returns the largest of the left half's answer, the right half's answer, and the best sum crossing the middle (best suffix ending at mid + best prefix starting at mid + 1). The program prints the top-level left, right and crossing values and the answer. What is printed?`,
      difficulty,
      watchedVars: ["L", "R", "C"],
      code,
      lineTags,
      mutations: [
        { tag: "max-crossing-forgotten", whyWrong: "This output never considers subarrays that cross the middle. The best subarray may use elements from both halves.", code: mut("noCross") },
        { tag: "max-subarray-crossing-one-side", whyWrong: "This output builds the crossing sum from the left part only. A crossing subarray takes the best suffix of the left half PLUS the best prefix of the right half.", code: mut("leftOnly") },
        { tag: "max-subarray-whole-array", whyWrong: "This output takes the whole range as the crossing candidate. The crossing sum is the BEST suffix of the left half plus the best prefix of the right half, which can drop negative ends.", code: mut("wholeRange") },
      ],
      explain: (answer) => `At the top level the middle elements ${a[mid]} and ${a[mid + 1]} make the crossing sum large; the answer is the largest of the three cases. Output: ${answer}`,
    };
  },
};
