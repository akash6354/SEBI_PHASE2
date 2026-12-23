/**
 * Output questions on counting inversions during merge sort: while merging, taking an element from the RIGHT half
 * while the left half still has (mid − i + 1) elements means each of those forms an inversion with it. The
 * program prints the count added by each merge (in completion order) and the total. Wrong options are executed
 * mutations: counting 1 per right-half pick, taking equal elements from the right first (counting equal pairs),
 * and counting the remaining right elements instead.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "countOne" | "tieRight" | "countRight";
type P = { a: number[] };

function program(lang: Lang, p: P, m: Mut): string {
  const le = m === "tieRight" ? "<" : "<=";
  const add = m === "countOne" ? "1" : m === "countRight" ? "hi - j + 1" : "mid - i + 1";
  if (lang === "python") {
    return [
      `a = [${p.a.join(", ")}]`,
      "per = []",
      "def sort(lo, hi):",
      "    if lo >= hi:",
      "        return 0",
      "    mid = (lo + hi) // 2",
      "    c = sort(lo, mid) + sort(mid + 1, hi)",
      "    tmp, i, j, here = [], lo, mid + 1, 0",
      "    while i <= mid and j <= hi:",
      `        if a[i] ${le} a[j]:`,
      "            tmp.append(a[i]); i += 1",
      "        else:",
      `            here += ${add}`,
      "            tmp.append(a[j]); j += 1",
      "    tmp += a[i:mid + 1] + a[j:hi + 1]",
      "    a[lo:hi + 1] = tmp",
      "    per.append(here)",
      "    return c + here",
      "total = sort(0, len(a) - 1)",
      'print(" ".join(map(str, per)), "total=" + str(total))',
    ].join("\n");
  }
  const java = lang === "java";
  const st = java ? "    static " : "";
  const helper = [
    java ? `    static int[] a = {${p.a.join(", ")}};` : `int a[] = {${p.a.join(", ")}};`,
    java ? "    static StringBuilder per = new StringBuilder();" : "std::string per;",
    `${st}long sort(int lo, int hi) {`,
    "        if (lo >= hi) return 0;",
    "        int mid = (lo + hi) / 2;",
    "        long c = sort(lo, mid) + sort(mid + 1, hi), here = 0;",
    java ? "        int[] tmp = new int[hi - lo + 1];" : "        std::vector<int> tmp(hi - lo + 1);",
    "        int i = lo, j = mid + 1, k = 0;",
    `        while (i <= mid && j <= hi) { if (a[i] ${le} a[j]) tmp[k++] = a[i++]; else { here += ${add}; tmp[k++] = a[j++]; } }`,
    "        while (i <= mid) tmp[k++] = a[i++];",
    "        while (j <= hi) tmp[k++] = a[j++];",
    "        for (int q = 0; q < k; q++) a[lo + q] = tmp[q];",
    `        ${java ? 'per.append(per.length() > 0 ? " " : "").append(here);' : 'per += (per.empty() ? "" : " ") + std::to_string(here);'}`,
    "        return c + here;",
    "    }",
  ].join("\n");
  const lines = [`long total = sort(0, ${p.a.length - 1});`, java ? 'System.out.println(per + " total=" + total);' : 'std::cout << per << " total=" << total << std::endl;'];
  return java ? javaProg(lines, helper) : cppProg(lines, helper, "#include <iostream>\n#include <string>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-merge-inversions",
  version: "1",
  nodeIds: ["algo.dc.inversions"],
  type: "output",
  subconcepts: ["inversions-during-merge", "inversion-definition"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 5639);
    const difficulty = difficultyOf(seed);
    const n = { easy: 4, medium: 5, hard: 6, exam_plus: 7 }[difficulty];
    const a = Array.from({ length: n }, () => r.int(1, 9));
    if (new Set(a).size === n) a[n - 1] = a[0]; // a repeated value makes the tie rule matter
    const p: P = { a };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["mid - i + 1", "inversions-during-merge"], ["<= a[j]", "inversion-definition"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Merge sort on [${a.join(", ")}] counts inversions while merging: whenever an element is taken from the right half, every element still waiting in the left half (mid − i + 1 of them) is larger, so each forms an inversion. Ties take the left element first. The program prints the inversions found by each merge (in the order merges finish) and the total. What is printed?`,
      difficulty,
      watchedVars: ["i", "j", "here"],
      code,
      lineTags,
      mutations: [
        { tag: "merge-count-one", whyWrong: "This output adds 1 per element taken from the right half. That element is smaller than ALL remaining left elements, so it adds mid − i + 1 inversions.", code: mut("countOne") },
        { tag: "inversion-miscount", whyWrong: "This output takes the right element when the two are equal, which counts equal pairs as inversions. An inversion needs a[i] > a[j] strictly.", code: mut("tieRight") },
        { tag: "inversion-count-wrong-side", whyWrong: "This output counts the elements left in the RIGHT half. The inversions are with the left-half elements still waiting, mid − i + 1 of them.", code: mut("countRight") },
      ],
      explain: (answer) => `Each merge counts the pairs (left element, right element) that are out of order; adding the merges gives all inversions. Output: ${answer}`,
    };
  },
};
