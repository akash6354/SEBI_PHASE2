/**
 * Output questions on heap sort: build a max-heap, then k times swap the root to position end and sift the new
 * root down within a[0..end). The program prints the array after k extraction passes.
 * Wrong options are executed mutations: the sift range not shrunk (sorted tail sifted back in), a sift that
 * swaps with the left child only, and a sift that stops after one swap.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "noShrink" | "leftOnly" | "oneSwap";
type P = { a: number[]; k: number };

function program(lang: Lang, p: P, m: Mut): string {
  const rightTest = m === "leftOnly" ? "false" : "r < n && a[r] > a[big]";
  if (lang === "python") {
    return [
      `a, k = [${p.a.join(", ")}], ${p.k}`,
      "def sift(i, n):",
      "    while True:",
      "        big, l, r = i, 2 * i + 1, 2 * i + 2",
      "        if l < n and a[l] > a[big]:",
      "            big = l",
      `        if ${m === "leftOnly" ? "False" : "r < n and a[r] > a[big]"}:`,
      "            big = r",
      "        if big == i:",
      "            return",
      "        a[i], a[big] = a[big], a[i]",
      `        ${m === "oneSwap" ? "return" : "i = big"}`,
      "n = len(a)",
      "for i in range(n // 2 - 1, -1, -1):",
      "    sift(i, n)",
      "for end in range(n - 1, n - 1 - k, -1):",
      "    a[0], a[end] = a[end], a[0]",
      `    sift(0, ${m === "noShrink" ? "n" : "end"})`,
      'print(" ".join(map(str, a)))',
    ].join("\n");
  }
  const java = lang === "java";
  const ind = java ? "    " : "";
  const fn = [
    `${ind}${java ? "static " : ""}void sift(${java ? "int[] a" : "std::vector<int> &a"}, int i, int n) {`,
    `${ind}    while (true) {`,
    `${ind}        int big = i, l = 2 * i + 1, r = 2 * i + 2;`,
    `${ind}        if (l < n && a[l] > a[big]) big = l;`,
    `${ind}        if (${rightTest}) big = r;`,
    `${ind}        if (big == i) return;`,
    `${ind}        int t = a[i]; a[i] = a[big]; a[big] = t;`,
    `${ind}        ${m === "oneSwap" ? "return;" : "i = big;"}`,
    `${ind}    }`,
    `${ind}}`,
  ].join("\n");
  const lines = [
    java ? `int[] a = {${p.a.join(", ")}};` : `std::vector<int> a = {${p.a.join(", ")}};`,
    `int n = ${p.a.length}, k = ${p.k};`,
    "for (int i = n / 2 - 1; i >= 0; i--) sift(a, i, n);",
    `for (int end = n - 1; end > n - 1 - k; end--) { int t = a[0]; a[0] = a[end]; a[end] = t; sift(a, 0, ${m === "noShrink" ? "n" : "end"}); }`,
    java ? "StringBuilder s = new StringBuilder();" : "std::string s;",
    `for (int x : a) ${java ? 's.append(s.length() > 0 ? " " : "").append(x);' : 's += (s.empty() ? "" : " ") + std::to_string(x);'}`,
    java ? "System.out.println(s);" : "std::cout << s << std::endl;",
  ];
  return java ? javaProg(lines, fn) : cppProg(lines, fn, "#include <iostream>\n#include <string>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-heapsort-passes",
  version: "1",
  nodeIds: ["ds.heap.sort"],
  type: "output",
  subconcepts: ["heapsort-steps", "heapsort-array-after-pass"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 2521);
    const difficulty = difficultyOf(seed);
    const n = { easy: 6, medium: 7, hard: 8, exam_plus: 8 }[difficulty];
    const k = { easy: 1, medium: 2, hard: r.int(2, 3), exam_plus: 3 }[difficulty];
    const a = r.shuffle(Array.from({ length: 30 }, (_, x) => x + 1)).slice(0, n);
    const p: P = { a, k };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["a[0], a[end] = a[end], a[0]", "heapsort-steps"], ["a[0] = a[end]", "heapsort-steps"], ["sift(0, end)", "heapsort-array-after-pass"], ["sift(a, 0, end)", "heapsort-array-after-pass"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Heap sort on [${a.join(", ")}]: after building a max-heap, each pass swaps the root with the last element of the heap and sifts the new root down over the shrunken heap. What is the array after ${k} pass${k > 1 ? "es" : ""}?`,
      difficulty,
      watchedVars: ["a", "end", "big"],
      code,
      lineTags,
      mutations: [
        { tag: "heapsort-shrink-wrong", whyWrong: "This output sifts over the whole array, pulling the already-placed maximum back into the heap. Each pass sifts only within a[0..end).", code: mut("noShrink") },
        { tag: "heap-sift-wrong", whyWrong: "This output only ever compares with the left child. Sift-down swaps with the LARGER of the two children.", code: mut("leftOnly") },
        { tag: "heap-sift-wrong-depth", whyWrong: "This output stops sifting after one swap. The node keeps moving down until both its children are smaller.", code: mut("oneSwap") },
      ],
      explain: (answer) => `After build-heap the maximum is at index 0; each pass moves it to the end of the heap region and restores the heap on the rest, so after ${k} pass${k > 1 ? "es" : ""} the last ${k} positions hold the largest values in order. Output: ${answer}`,
    };
  },
};
