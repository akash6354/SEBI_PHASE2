/**
 * Output questions on top-down merge sort: sort(lo, hi) splits at mid = (lo + hi) / 2, sorts the left half, then
 * the right half, then merges; each finished merge prints the merged run, and element comparisons are counted.
 * Wrong options are executed mutations: printing each range BEFORE sorting it (pre-order, unsorted runs), the
 * split rounded up (the left half one element bigger), and every element copied counted as a comparison.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "preorder" | "splitUp" | "countCopies";
type P = { a: number[] };

function program(lang: Lang, p: P, m: Mut): string {
  const mid = m === "splitUp" ? "(lo + hi + 1) / 2" : "(lo + hi) / 2";
  const leftEnd = m === "splitUp" ? "mid - 1" : "mid";
  const rightStart = m === "splitUp" ? "mid" : "mid + 1";
  if (lang === "python") {
    return [
      `a = [${p.a.join(", ")}]`,
      "runs, cmp = [], 0",
      "def sort(lo, hi):",
      "    global cmp",
      "    if lo >= hi:",
      "        return",
      `    mid = ${mid.replace("/", "//")}`,
      ...(m === "preorder" ? ['    runs.append("".join(map(str, a[lo:hi + 1])))'] : []),
      `    sort(lo, ${leftEnd})`,
      `    sort(${rightStart}, hi)`,
      `    left, right = a[lo:${leftEnd} + 1], a[${rightStart}:hi + 1]`,
      "    i = j = 0",
      "    k = lo",
      "    while i < len(left) and j < len(right):",
      ...(m === "countCopies" ? [] : ["        cmp += 1"]),
      "        if left[i] <= right[j]:",
      "            a[k] = left[i]; i += 1",
      "        else:",
      "            a[k] = right[j]; j += 1",
      "        k += 1",
      "    rest = left[i:] + right[j:]",
      "    a[k:hi + 1] = rest",
      ...(m === "countCopies" ? ["    cmp += hi - lo + 1"] : []),
      ...(m === "preorder" ? [] : ['    runs.append("".join(map(str, a[lo:hi + 1])))']),
      "sort(0, len(a) - 1)",
      'print(" ".join(runs), "cmp=" + str(cmp))',
    ].join("\n");
  }
  const java = lang === "java";
  const ind = java ? "    " : "";
  const st = java ? "static " : "";
  const app = java ? 'runs.append(runs.length() > 0 ? " " : ""); for (int q = lo; q <= hi; q++) runs.append(a[q]);' : 'runs += runs.empty() ? "" : " "; for (int q = lo; q <= hi; q++) runs += std::to_string(a[q]);';
  const helper = [
    java ? `${ind}static int[] a = {${p.a.join(", ")}};` : `int a[] = {${p.a.join(", ")}};`,
    java ? `${ind}static StringBuilder runs = new StringBuilder();` : "std::string runs;",
    `${ind}${st}int cmp = 0;`,
    `${ind}${st}void sort(int lo, int hi) {`,
    `${ind}    if (lo >= hi) return;`,
    `${ind}    int mid = ${mid};`,
    ...(m === "preorder" ? [`${ind}    ${app}`] : []),
    `${ind}    sort(lo, ${leftEnd}); sort(${rightStart}, hi);`,
    java ? `${ind}    int[] tmp = new int[hi - lo + 1];` : "    std::vector<int> tmp(hi - lo + 1);",
    `${ind}    int i = lo, j = ${rightStart}, k = 0;`,
    `${ind}    while (i <= ${leftEnd} && j <= hi) { ${m === "countCopies" ? "" : "cmp++; "}tmp[k++] = a[i] <= a[j] ? a[i++] : a[j++]; }`,
    `${ind}    while (i <= ${leftEnd}) tmp[k++] = a[i++];`,
    `${ind}    while (j <= hi) tmp[k++] = a[j++];`,
    `${ind}    for (int q = 0; q < k; q++) a[lo + q] = tmp[q];`,
    ...(m === "countCopies" ? [`${ind}    cmp += hi - lo + 1;`] : []),
    ...(m === "preorder" ? [] : [`${ind}    ${app}`]),
    `${ind}}`,
  ].join("\n");
  const lines = [`sort(0, ${p.a.length - 1});`, java ? 'System.out.println(runs + " cmp=" + cmp);' : 'std::cout << runs << " cmp=" << cmp << std::endl;'];
  return java ? javaProg(lines, helper) : cppProg(lines, helper, "#include <iostream>\n#include <string>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-merge-recursion-order",
  version: "1",
  nodeIds: ["algo.sort.merge"],
  type: "output",
  subconcepts: ["merge-sort-recursion-order", "merge-comparisons", "merge-step"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 5953);
    const difficulty = difficultyOf(seed);
    const n = { easy: 4, medium: 5, hard: 6, exam_plus: 7 }[difficulty];
    const a = r.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, n);
    const p: P = { a };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["sort(lo, mid)", "merge-sort-recursion-order"], ["cmp += 1", "merge-comparisons"], ["cmp++", "merge-comparisons"], ["<= right[j]", "merge-step"], ["a[i] <= a[j]", "merge-step"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Merge sort on [${a.join(", ")}]: sort(lo, hi) splits at mid = (lo + hi) / 2, sorts the left half, then the right half, then merges them and prints the merged run (digits run together). Element comparisons during merging are counted. What is printed?`,
      difficulty,
      watchedVars: ["lo", "hi", "mid", "cmp"],
      code,
      lineTags,
      mutations: [
        { tag: "merge-order-confused", whyWrong: "This output prints each range when the call STARTS, before its halves are sorted. A run is printed only after its merge, so small runs come first (post-order).", code: mut("preorder") },
        { tag: "merge-step-misread", whyWrong: "This output rounds the split up, making the left half the bigger one. mid = (lo + hi) / 2 rounds down, so the left half gets the extra element.", code: mut("splitUp") },
        { tag: "merge-comparisons-miscounted", whyWrong: "This count adds one per element copied. A merge compares only while both halves still have elements; leftovers are copied without comparing.", code: mut("countCopies") },
      ],
      explain: (answer) => `Runs are printed in post-order: left half fully sorted, then right half, then their merge. Output: ${answer}`,
    };
  },
};
