/**
 * Output questions on bubble sort with a shrinking inner bound and the early-exit flag. The program prints the
 * array after pass K, then the total passes, comparisons and swaps. Wrong options are executed mutations:
 * inner bound not shrinking, early exit removed, comparison direction flipped, a swap counted on every comparison.
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "noShrink" | "noEarly" | "desc" | "swapEvery";

function cLike(lang: Lang, a: number[], K: number, mut: Mut): string {
  const ind = lang === "java" ? "        " : "    ";
  const bound = mut === "noShrink" ? "n - 1" : "n - 1 - p";
  const cmpOp = mut === "desc" ? "<" : ">";
  const T = lang === "java" ? "true" : "1", F = lang === "java" ? "false" : "0";
  const printArr = lang === "c"
    ? `for (int k = 0; k < n; k++) printf(k ? " %d" : "%d", a[k]); printf("\\n");`
    : lang === "cpp"
      ? "for (int k = 0; k < n; k++) std::cout << (k ? \" \" : \"\") << a[k]; std::cout << \"\\n\";"
      : "StringBuilder s = new StringBuilder(); for (int k = 0; k < n; k++) s.append(k > 0 ? \" \" : \"\").append(a[k]); System.out.println(s);";
  const fin = lang === "c" ? 'printf("passes=%d comparisons=%d swaps=%d\\n", passes, cmp, sw);'
    : lang === "cpp" ? 'std::cout << "passes=" << passes << " comparisons=" << cmp << " swaps=" << sw << std::endl;'
      : 'System.out.println("passes=" + passes + " comparisons=" + cmp + " swaps=" + sw);';
  const body = [
    lang === "java" ? `int[] a = {${a.join(", ")}};` : `int a[] = {${a.join(", ")}};`,
    `int n = ${a.length}, passes = 0, cmp = 0, sw = 0, t = 0;`,
    "for (int p = 0; p < n - 1; p++) {",
    `    ${lang === "java" ? "boolean" : "int"} swapped = ${F};`,
    `    for (int j = 0; j < ${bound}; j++) {`,
    "        cmp++;",
    mut === "swapEvery" ? "        sw++;" : "",
    `        if (a[j] ${cmpOp} a[j + 1]) { t = a[j]; a[j] = a[j + 1]; a[j + 1] = t; ${mut === "swapEvery" ? "" : "sw++; "}swapped = ${T}; }`,
    "    }",
    "    passes++;",
    `    if (passes == ${K}) { ${printArr} }`,
    mut === "noEarly" ? (lang === "java" ? "    if (swapped) t = t + 0;" : "    (void)swapped;") : "    if (!swapped) break;",
    "}",
    fin,
  ].filter((s) => s !== "").map((s) => ind + s).join("\n");
  return lang === "c" ? C_MAIN(body) : lang === "cpp" ? CPP_MAIN(body) : JAVA_MAIN(body);
}

function python(a: number[], K: number, mut: Mut): string {
  return [
    `a = [${a.join(", ")}]`,
    "n = len(a)",
    "passes = cmp = sw = 0",
    "for p in range(n - 1):",
    "    swapped = False",
    `    for j in range(${mut === "noShrink" ? "n - 1" : "n - 1 - p"}):`,
    "        cmp += 1",
    ...(mut === "swapEvery" ? ["        sw += 1"] : []),
    `        if a[j] ${mut === "desc" ? "<" : ">"} a[j + 1]:`,
    "            a[j], a[j + 1] = a[j + 1], a[j]",
    ...(mut === "swapEvery" ? [] : ["            sw += 1"]),
    "            swapped = True",
    "    passes += 1",
    `    if passes == ${K}:`,
    "        print(*a)",
    ...(mut === "noEarly" ? [] : ["    if not swapped:", "        break"]),
    'print(f"passes={passes} comparisons={cmp} swaps={sw}")',
  ].join("\n");
}

function program(lang: Lang, a: number[], K: number, mut: Mut): string {
  return lang === "python" ? python(a, K, mut) : cLike(lang, a, K, mut);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-bubble-passes",
  version: "1",
  nodeIds: ["algo.sort.bubble"],
  type: "output",
  subconcepts: ["bubble-pass", "bubble-largest-to-end", "bubble-early-exit", "bubble-swap-count", "bubble-comparisons"],
  languages: LANGS,
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 8642);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const n = { easy: 5, medium: 6, hard: 7, exam_plus: 7 }[difficulty];
    let a: number[];
    if (difficulty === "hard" || difficulty === "exam_plus") {
      // nearly sorted: a sorted run with two elements displaced, so early exit matters
      a = Array.from({ length: n }, (_, i) => (i + 1) * r.int(2, 3) + r.int(0, 1));
      a.sort((x, y) => x - y);
      const i = r.int(0, n - 3), j = r.int(i + 1, n - 1);
      [a[i], a[j]] = [a[j], a[i]];
    } else a = Array.from({ length: n }, () => r.int(1, 30));
    // simulate to choose K within the passes actually run
    const b = [...a];
    let passes = 0;
    for (let p = 0; p < n - 1; p++) {
      let s = false;
      for (let j = 0; j < n - 1 - p; j++) if (b[j] > b[j + 1]) { [b[j], b[j + 1]] = [b[j + 1], b[j]]; s = true; }
      passes++;
      if (!s) break;
    }
    if (passes < 2) return null;
    const K = r.int(1, Math.min(2, passes - 1));
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, a, K, null);
      lineTags[l] = tagLines(code[l]!, [["n - 1 - p", "bubble-largest-to-end"], ["cmp++", "bubble-comparisons"], ["cmp += 1", "bubble-comparisons"], ["sw++", "bubble-swap-count"], ["sw += 1", "bubble-swap-count"], ["swapped", "bubble-early-exit"], [`passes == ${K}`, "bubble-pass"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, a, K, mm)]));
    return {
      params: { a, K },
      stem: `Bubble sort (inner loop shrinks each pass; stops after a pass with no swap) on [${a.join(", ")}]. The array is printed after pass ${K}, then the totals. What is printed?`,
      difficulty,
      watchedVars: ["p", "j", "swapped"],
      code,
      lineTags,
      mutations: [
        { tag: "bubble-comparison-count-wrong", whyWrong: "This output compares all n − 1 pairs every pass. After pass p the last p elements are already in place, so the inner loop shrinks to n − 1 − p comparisons.", code: mut("noShrink") },
        { tag: "bubble-early-exit-ignored", whyWrong: "This output keeps going after a pass with no swaps. The swapped flag stops the sort as soon as one full pass makes no swap.", code: mut("noEarly") },
        { tag: "bubble-direction-wrong", whyWrong: "This output swaps when a[j] < a[j + 1], which sorts in descending order. Ascending bubble sort swaps when a[j] > a[j + 1], carrying the largest value to the end.", code: mut("desc") },
        { tag: "bubble-swap-count-wrong", whyWrong: "This output counts a swap for every comparison. A swap happens only when the pair is out of order.", code: mut("swapEvery") },
      ],
      explain: (answer) => "Each pass compares neighbours up to the unsorted boundary and swaps out-of-order pairs, carrying the largest remaining value to the end; the boundary shrinks by one per pass and the sort stops after a pass with no swap. Output:\n" + answer,
    };
  },
};
