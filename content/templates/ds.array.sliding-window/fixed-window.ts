/**
 * Output questions on a fixed-size sliding window: the sum of the first k elements, then for each step add the
 * entering element and subtract the leaving one, tracking the best sum, where that window starts, and how many
 * windows there are (n − k + 1). Wrong options are executed mutations: leaving element not subtracted, end
 * index reported instead of start, window count off by one, best never updated after the first window.
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "noRemove" | "endIndex" | "countWrong" | "firstKept";

function cLike(lang: Lang, a: number[], k: number, mut: Mut): string {
  const ind = lang === "java" ? "        " : "    ";
  const lines = [
    lang === "java" ? `int[] a = {${a.join(", ")}};` : `int a[] = {${a.join(", ")}};`,
    `int n = ${a.length}, k = ${k}, s = 0;`,
    "for (int i = 0; i < k; i++) s += a[i];",
    `int best = s, start = 0, windows = ${mut === "countWrong" ? 0 : 1};`,
    "for (int i = k; i < n; i++) {",
    mut === "noRemove" ? "    s += a[i];" : "    s += a[i] - a[i - k];",
    "    windows++;",
    `    if (s > best) { ${mut === "firstKept" ? "" : "best = s; "}start = ${mut === "endIndex" ? "i" : "i - k + 1"}; }`,
    "}",
    lang === "c" ? 'printf("best=%d start=%d windows=%d\\n", best, start, windows);' : lang === "cpp" ? 'std::cout << "best=" << best << " start=" << start << " windows=" << windows << std::endl;' : 'System.out.println("best=" + best + " start=" + start + " windows=" + windows);',
  ];
  const body = lines.map((l) => ind + l).join("\n");
  return lang === "c" ? C_MAIN(body) : lang === "cpp" ? CPP_MAIN(body) : JAVA_MAIN(body);
}

function python(a: number[], k: number, mut: Mut): string {
  return [
    `a, k = [${a.join(", ")}], ${k}`,
    "n = len(a)",
    "s = sum(a[:k])",
    `best, start, windows = s, 0, ${mut === "countWrong" ? 0 : 1}`,
    "for i in range(k, n):",
    mut === "noRemove" ? "    s += a[i]" : "    s += a[i] - a[i - k]",
    "    windows += 1",
    "    if s > best:",
    ...(mut === "firstKept" ? [] : ["        best = s"]),
    `        start = ${mut === "endIndex" ? "i" : "i - k + 1"}`,
    'print(f"best={best} start={start} windows={windows}")',
  ].join("\n");
}

function program(lang: Lang, a: number[], k: number, mut: Mut): string {
  return lang === "python" ? python(a, k, mut) : cLike(lang, a, k, mut);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-fixed-window",
  version: "1",
  nodeIds: ["ds.array.sliding-window"],
  type: "output",
  subconcepts: ["fixed-window-sum", "window-add-remove", "max-window"],
  languages: LANGS,
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 7531);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const n = { easy: 7, medium: 8, hard: 9, exam_plus: 10 }[difficulty];
    const k = { easy: 2, medium: 3, hard: 3, exam_plus: 4 }[difficulty];
    const lo = difficulty === "easy" ? 1 : -5;
    const a = Array.from({ length: n }, () => r.int(lo, 9));
    // the best window must be unique and not the first one, so every misreading shows
    const sums = Array.from({ length: n - k + 1 }, (_, s) => a.slice(s, s + k).reduce((x, y) => x + y, 0));
    const mx = Math.max(...sums);
    if (sums.indexOf(mx) === 0 || sums.filter((v) => v === mx).length > 1) return null;
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, a, k, null);
      lineTags[l] = tagLines(code[l]!, [["a[i] - a[i - k]", "window-add-remove"], ["s > best", "max-window"], ["s += a[i]", "fixed-window-sum"], ["sum(a[:k])", "fixed-window-sum"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, a, k, mm)]));
    return {
      params: { a, k },
      stem: `a = [${a.join(", ")}], window size k = ${k}. The program slides the window one step at a time (add the entering element, subtract the leaving one) and prints the largest window sum, the index where that window starts, and the number of windows. What is printed?`,
      difficulty,
      watchedVars: ["s", "best", "start"],
      code,
      lineTags,
      mutations: [
        { tag: "window-remove-forgotten", whyWrong: "This output adds each entering element without subtracting the one that leaves, so s becomes a running prefix sum instead of a window sum.", code: mut("noRemove") },
        { tag: "window-index-wrong", whyWrong: "This output reports the index of the window's LAST element. The window ending at i starts at i − k + 1.", code: mut("endIndex") },
        { tag: "window-count-wrong", whyWrong: `This output counts n − k windows. With n = ${n} and k = ${k} there are n − k + 1 = ${n - k + 1} windows (the first one included).`, code: mut("countWrong") },
        { tag: "max-window-first", whyWrong: "This output keeps the first window's sum as the best and only moves start. best must be updated whenever a larger sum appears.", code: mut("firstKept") },
      ],
      explain: (answer) => `Each slide does s += a[i] − a[i − k]; there are n − k + 1 windows, and the window ending at i starts at i − k + 1. Output: ${answer}`,
    };
  },
};
