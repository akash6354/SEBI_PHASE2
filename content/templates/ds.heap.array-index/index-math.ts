/**
 * Output questions on a 0-based array heap: parent (i - 1) / 2, children 2i + 1 and 2i + 2. The program prints
 * the values at node i's parent and children (-1 if absent) and counts heap-property violations
 * (a[parent] < a[child]) over the whole array — 0 for this max-heap.
 * Wrong options are executed mutations: 1-based formulas on the 0-based array, the property checked between
 * neighbours (as if the heap were sorted), and the property checked the min-heap way.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "oneBased" | "neighbours" | "minCheck";
type P = { a: number[]; i: number };

function program(lang: Lang, p: P, m: Mut): string {
  const par = m === "oneBased" ? "i / 2" : "(i - 1) / 2";
  const l = m === "oneBased" ? "2 * i" : "2 * i + 1";
  const rt = m === "oneBased" ? "2 * i + 1" : "2 * i + 2";
  if (lang === "python") {
    const pbad = m === "neighbours" ? "a[k] < a[k + 1]" : m === "minCheck" ? "a[k // 2] > a[k + 1]" : "a[k // 2] < a[k + 1]";
    return [
      `a, i = [${p.a.join(", ")}], ${p.i}`,
      "n = len(a)",
      "val = lambda j: a[j] if 0 <= j < n else -1",
      `parent, left, right = ${par.replace("/", "//")}, ${l}, ${rt}`,
      `bad = sum(1 for k in range(n - 1) if ${pbad})`,
      'print(f"parent={val(parent)} left={val(left)} right={val(right)} bad={bad}")',
    ].join("\n");
  }
  // child index c = k + 1 has parent (c - 1) / 2 = k / 2
  const cbad = m === "neighbours" ? "a[k] < a[k + 1]" : m === "minCheck" ? "a[k / 2] > a[k + 1]" : "a[k / 2] < a[k + 1]";
  const java = lang === "java";
  const n = p.a.length;
  const lines = [
    java ? `int[] a = {${p.a.join(", ")}};` : `std::vector<int> a = {${p.a.join(", ")}};`,
    `int n = ${n}, i = ${p.i};`,
    `int parent = ${par}, left = ${l}, right = ${rt};`,
    "int bad = 0;",
    `for (int k = 0; k + 1 < n; k++) if (${cbad}) bad++;`,
    java
      ? 'System.out.println("parent=" + val(a, parent) + " left=" + val(a, left) + " right=" + val(a, right) + " bad=" + bad);'
      : 'std::cout << "parent=" << val(a, parent) << " left=" << val(a, left) << " right=" << val(a, right) << " bad=" << bad << std::endl;',
  ];
  const helper = java ? "    static int val(int[] a, int j) { return j >= 0 && j < a.length ? a[j] : -1; }" : "int val(const std::vector<int> &a, int j) { return j >= 0 && j < static_cast<int>(a.size()) ? a[j] : -1; }";
  return java ? javaProg(lines, helper) : cppProg(lines, helper, "#include <iostream>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-heap-index-math",
  version: "1",
  nodeIds: ["ds.heap.array-index"],
  type: "output",
  subconcepts: ["heap-parent-index", "heap-child-index", "heap-property", "heap-one-based-vs-zero-based"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 1129);
    const difficulty = difficultyOf(seed);
    const n = { easy: 7, medium: 8, hard: 9, exam_plus: 10 }[difficulty];
    // a random max-heap: insert distinct values with sift-up
    const vals = r.shuffle(Array.from({ length: 40 }, (_, k) => k + 10)).slice(0, n);
    const a: number[] = [];
    for (const v of vals) {
      a.push(v);
      for (let c = a.length - 1; c > 0 && a[(c - 1) >> 1] < a[c]; c = (c - 1) >> 1) [a[c], a[(c - 1) >> 1]] = [a[(c - 1) >> 1], a[c]];
    }
    if (a.every((x, k) => k === 0 || a[k - 1] > x)) return null; // a sorted array would hide the neighbour mutant
    const i = r.int(1, Math.floor((n - 2) / 2));
    const p: P = { a, i };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["(i - 1)", "heap-parent-index"], ["2 * i + 1", "heap-child-index"], ["bad", "heap-property"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `The max-heap [${a.join(", ")}] is stored 0-based. For node i = ${i} the program prints the values at its parent and two children (-1 if a child is missing), and counts heap-property violations a[parent] < a[child] over the array. What is printed?`,
      difficulty,
      watchedVars: ["parent", "left", "right", "bad"],
      code,
      lineTags,
      mutations: [
        { tag: "heap-index-base-mixed", whyWrong: "This output uses the 1-based formulas i / 2, 2i and 2i + 1 on a 0-based array. With index 0 as the root, parent = (i - 1) / 2 and children are 2i + 1 and 2i + 2.", code: mut("oneBased") },
        { tag: "heap-property-misread", whyWrong: "This count compares each element with its NEIGHBOUR, as if a heap were sorted. The heap property is only parent >= child.", code: mut("neighbours") },
        { tag: "heap-default-order", whyWrong: "This count tests the min-heap rule (parent <= child). The array is a max-heap, where every parent is at least its children.", code: mut("minCheck") },
      ],
      explain: (answer) => `Node ${i}: parent ${Math.floor((i - 1) / 2)}, children ${2 * i + 1} and ${2 * i + 2}. Every parent is >= its children, so there are no violations. Output: ${answer}`,
    };
  },
};
