/**
 * Output questions on the merge step of merge sort: two sorted arrays are merged; the merged array and the
 * number of element comparisons are printed. Wrong options come from executed mutations (leftovers dropped,
 * only one side's leftovers copied, arrays concatenated without merging, loop bound off by one).
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "noLeft" | "onlyA" | "concat" | "bound";

function sortedArr(r: ReturnType<typeof prng>, n: number): number[] {
  const xs: number[] = [];
  for (let i = 0; i < n; i++) xs.push(r.int(1, 30));
  return xs.sort((a, b) => a - b);
}

function program(lang: Lang, a: number[], b: number[], mut: Mut): string {
  const n = a.length, m = b.length;
  const lim = mut === "bound" ? "n - 1" : "n";
  const leftA = mut === "noLeft" || mut === "concat" ? "" : "WA";
  const leftB = mut === "noLeft" || mut === "onlyA" || mut === "concat" ? "" : "WB";
  if (lang === "python") {
    const lines = [
      `a = [${a.join(", ")}]`,
      `b = [${b.join(", ")}]`,
      `n, m = ${n}, ${m}`,
      "out, cmp = [], 0",
      "i = j = 0",
    ];
    if (mut === "concat") lines.push("out = a + b");
    else {
      lines.push(`while i < ${lim} and j < m:`, "    cmp += 1", "    if a[i] <= b[j]:", "        out.append(a[i])", "        i += 1", "    else:", "        out.append(b[j])", "        j += 1");
      if (leftA) lines.push("out += a[i:]");
      if (leftB) lines.push("out += b[j:]");
    }
    lines.push("print(*out)", "print('comparisons =', cmp)");
    return lines.join("\n");
  }
  const decl = lang === "java"
    ? [`        int[] a = {${a.join(", ")}};`, `        int[] b = {${b.join(", ")}};`, `        int[] out = new int[${n + m}];`]
    : [`    int a[] = {${a.join(", ")}};`, `    int b[] = {${b.join(", ")}};`, `    int out[${n + m}];`];
  const ind = lang === "java" ? "        " : "    ";
  const body = [
    ...decl,
    `${ind}int n = ${n}, m = ${m}, i = 0, j = 0, k = 0, cmp = 0;`,
  ];
  if (mut === "concat") {
    body.push(`${ind}while (i < n) out[k++] = a[i++];`, `${ind}while (j < m) out[k++] = b[j++];`);
  } else {
    body.push(
      `${ind}while (i < ${lim} && j < m) {`,
      `${ind}    cmp++;`,
      `${ind}    if (a[i] <= b[j]) out[k++] = a[i++];`,
      `${ind}    else out[k++] = b[j++];`,
      `${ind}}`,
    );
    if (leftA) body.push(`${ind}while (i < n) out[k++] = a[i++];`);
    if (leftB) body.push(`${ind}while (j < m) out[k++] = b[j++];`);
  }
  if (lang === "c") {
    body.push(`${ind}for (int t = 0; t < k; t++) printf(t ? " %d" : "%d", out[t]);`, `${ind}printf("\\ncomparisons = %d\\n", cmp);`);
    return C_MAIN(body.join("\n"));
  }
  if (lang === "cpp") {
    body.push(`${ind}for (int t = 0; t < k; t++) std::cout << (t ? " " : "") << out[t];`, `${ind}std::cout << "\\ncomparisons = " << cmp << std::endl;`);
    return CPP_MAIN(body.join("\n"));
  }
  body.push(`${ind}StringBuilder s = new StringBuilder();`, `${ind}for (int t = 0; t < k; t++) s.append(t > 0 ? " " : "").append(out[t]);`, `${ind}System.out.println(s);`, `${ind}System.out.println("comparisons = " + cmp);`);
  return JAVA_MAIN(body.join("\n"));
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-merge-step",
  version: "1",
  nodeIds: ["algo.sort.merge"],
  type: "output",
  subconcepts: ["merge-step", "merge-comparisons"],
  languages: LANGS,
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 911);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const [n, m] = { easy: [3, 3], medium: [4, 3], hard: [5, 4], exam_plus: [6, 5] }[difficulty];
    const a = sortedArr(r, n), b = sortedArr(r, m);
    if (a[n - 1] === b[m - 1]) return null;
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, a, b, null);
      lineTags[l] = tagLines(code[l]!, [["a[i] <= b[j]", "merge-step"], ["cmp", "merge-comparisons"], ["while (i < n) out", "merge-step"], ["out += a[i:]", "merge-step"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, a, b, mm)]));
    return {
      params: { a, b },
      stem: `Two sorted arrays a = [${a.join(", ")}] and b = [${b.join(", ")}] are merged as in merge sort; each a[i] vs b[j] test counts as one comparison. What is printed?`,
      difficulty,
      watchedVars: ["i", "j", "k", "cmp"],
      code,
      lineTags,
      mutations: [
        { tag: "merge-leftover-forgotten", whyWrong: "This output stops when one array runs out. The remaining elements of the other array must still be copied.", code: mut("noLeft") },
        { tag: "merge-remainder-lost", whyWrong: "This output copies only a's leftovers. Whichever array still has elements must be copied — here that includes b.", code: mut("onlyA") },
        { tag: "merge-concatenated", whyWrong: "This output just joins a and b. Merging repeatedly takes the smaller front element, producing one sorted array.", code: mut("concat") },
        { tag: "off-by-one-bound", whyWrong: "This output stops the main loop one element of a too early (i < n − 1).", code: mut("bound") },
      ],
      explain: (answer) => `Take the smaller front element each time (a's on ties), counting one comparison per test, then copy whatever is left of the other array. Comparisons ≤ n + m − 1. Output:\n${answer}`,
    };
  },
};
