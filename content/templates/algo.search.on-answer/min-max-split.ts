/**
 * Output questions on binary search over the answer: split an array into at most k contiguous parts so that the
 * largest part-sum is as small as possible. lo = max(a), hi = sum(a); while lo < hi: mid = (lo + hi) / 2;
 * if feasible(mid) hi = mid else lo = mid + 1. The program prints the answer and how many probes were made.
 * Wrong options are executed mutations: hi = mid - 1 on success (can step past the first feasible value),
 * lo starting at 1 (a wider space: same answer, more probes), and feasibility tested as "fewer than k parts".
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "hiMinus" | "loOne" | "strictParts" | "geCap";
type P = { a: number[]; k: number };

function program(lang: Lang, p: P, m: Mut): string {
  const cmp = m === "strictParts" ? "<" : "<=";
  if (lang === "python") {
    return [
      "def feasible(a, k, cap):",
      "    parts, cur = 1, 0",
      "    for x in a:",
      `        if cur + x ${m === "geCap" ? ">=" : ">"} cap:`,
      "            parts, cur = parts + 1, x",
      "        else:",
      "            cur += x",
      `    return parts ${cmp} k`,
      "",
      `a, k = [${p.a.join(", ")}], ${p.k}`,
      `lo, hi = ${m === "loOne" ? "1" : "max(a)"}, sum(a)`,
      "probes = 0",
      "while lo < hi:",
      "    mid = (lo + hi) // 2",
      "    probes += 1",
      "    if feasible(a, k, mid):",
      `        hi = mid${m === "hiMinus" ? " - 1" : ""}`,
      "    else:",
      "        lo = mid + 1",
      "print(lo, probes)",
    ].join("\n");
  }
  const java = lang === "java";
  const A = java ? "int[] a" : "const std::vector<int> &a";
  const fn = [
    `${java ? "    static " : ""}boolean feasible(${A}, int k, int cap) {`.replace("boolean", java ? "boolean" : "bool"),
    `${java ? "    " : ""}    int parts = 1, cur = 0;`,
    `${java ? "    " : ""}    for (int x : a) { if (cur + x ${m === "geCap" ? ">=" : ">"} cap) { parts++; cur = x; } else cur += x; }`,
    `${java ? "    " : ""}    return parts ${cmp} k;`,
    `${java ? "    " : ""}}`,
  ].join("\n");
  const lines = [
    java ? `int[] a = {${p.a.join(", ")}};` : `std::vector<int> a = {${p.a.join(", ")}};`,
    `int k = ${p.k};`,
    "int lo = 0, hi = 0;",
    "for (int x : a) { lo = Math.max(lo, x); hi += x; }".replace("Math.max", java ? "Math.max" : "std::max"),
    ...(m === "loOne" ? ["lo = 1;"] : []),
    "int probes = 0;",
    `while (lo < hi) { int mid = (lo + hi) / 2; probes++; if (feasible(a, k, mid)) hi = mid${m === "hiMinus" ? " - 1" : ""}; else lo = mid + 1; }`,
    java ? 'System.out.println(lo + " " + probes);' : 'std::cout << lo << " " << probes << std::endl;',
  ];
  return java ? javaProg(lines, fn) : cppProg(lines, fn, "#include <algorithm>\n#include <iostream>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-min-max-split",
  version: "1",
  nodeIds: ["algo.search.on-answer"],
  type: "output",
  subconcepts: ["monotone-predicate", "search-space-bounds", "min-max-feasibility"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 2851);
    const difficulty = difficultyOf(seed);
    const n = { easy: 4, medium: 5, hard: 6, exam_plus: 7 }[difficulty];
    const a = Array.from({ length: n }, () => r.int(1, 15));
    const k = r.int(2, Math.min(4, n - 1));
    const p: P = { a, k };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["parts <= k", "monotone-predicate"], ["max(a)", "search-space-bounds"], ["std::max(lo, x)", "search-space-bounds"], ["Math.max(lo, x)", "search-space-bounds"], ["hi = mid", "min-max-feasibility"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Split [${a.join(", ")}] into at most ${k} contiguous parts minimising the largest part-sum. A binary search over the answer runs from max(a) to sum(a), keeping hi = mid when mid is feasible. The program prints the answer and the number of probes. What is printed?`,
      difficulty,
      watchedVars: ["lo", "hi", "mid", "probes"],
      code,
      lineTags,
      mutations: [
        { tag: "answer-first-vs-last", whyWrong: "This output sets hi = mid - 1 after a feasible mid. mid may itself be the smallest feasible value, so the search must keep it (hi = mid).", code: mut("hiMinus") },
        { tag: "search-space-bounds-wrong", whyWrong: "This output starts the search at 1. No answer can be below the largest element, so the search starts at max(a); starting lower wastes probes.", code: mut("loOne") },
        { tag: "off-by-one-bound", whyWrong: "This output starts a new part when the running sum would EQUAL the cap. A part whose sum is exactly the cap is allowed; only exceeding it forces a new part.", code: mut("geCap") },
        { tag: "monotone-predicate-misused", whyWrong: `This output treats a cap as feasible only with fewer than ${k} parts. "At most ${k} parts" means parts <= ${k}.`, code: mut("strictParts") },
      ],
      explain: (answer) => `feasible(cap) is false for small caps and true from the answer upwards, so the search keeps hi = mid on success and lo = mid + 1 otherwise, starting from max(a) = ${Math.max(...a)} and sum(a) = ${a.reduce((x, y) => x + y, 0)}. Output: ${answer}`,
    };
  },
};
