/**
 * Output questions on counting comparisons in linear search with and without a sentinel. The plain loop tests the
 * bound (i < n) AND the key (a[i] != x) each step; the sentinel version stores x at a[n] first, so only the key is
 * tested, plus a final i < n check. The program prints both counts for a present key and for an absent one.
 * Wrong options are executed mutations: the bound test not counted, the sentinel's final check not counted, and
 * the sentinel loop still testing the bound.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "noBoundCount" | "noFinalCheck" | "sentinelBound";
type P = { a: number[]; hit: number; miss: number };

function program(lang: Lang, p: P, m: Mut): string {
  const n = p.a.length;
  if (lang === "python") {
    return [
      "def plain(a, x):",
      "    c, i = 0, 0",
      "    while True:",
      `        c += ${m === "noBoundCount" ? 0 : 1}`,
      "        if not i < len(a):",
      "            return c",
      "        c += 1",
      "        if a[i] == x:",
      "            return c",
      "        i += 1",
      "def sentinel(a, x):",
      "    b, c, i = a + [x], 0, 0",
      "    while True:",
      ...(m === "sentinelBound" ? ["        c += 1"] : []),
      "        c += 1",
      "        if b[i] == x:",
      "            break",
      "        i += 1",
      `    return c${m === "noFinalCheck" ? "" : " + 1"}`,
      `a = [${p.a.join(", ")}]`,
      `print(plain(a, ${p.hit}), sentinel(a, ${p.hit}), plain(a, ${p.miss}), sentinel(a, ${p.miss}))`,
    ].join("\n");
  }
  const java = lang === "java";
  const st = java ? "    static " : "";
  const helper = [
    `${st}int plain(${java ? "int[] a" : "const int *a"}, int n, int x) { int c = 0, i = 0; while (true) { c += ${m === "noBoundCount" ? 0 : 1}; if (!(i < n)) return c; c++; if (a[i] == x) return c; i++; } }`,
    `${st}int sentinel(${java ? "int[] a" : "const int *a"}, int n, int x) { ${java ? "int[] b = java.util.Arrays.copyOf(a, n + 1);" : "int b[16]; for (int k = 0; k < n; k++) b[k] = a[k];"} b[n] = x; int c = 0, i = 0; while (true) { ${m === "sentinelBound" ? "c++; " : ""}c++; if (b[i] == x) break; i++; } return c${m === "noFinalCheck" ? "" : " + 1"}; }`,
  ].join("\n");
  const lines = [
    java ? `int[] a = {${p.a.join(", ")}};` : `int a[] = {${p.a.join(", ")}};`,
    `int n = ${n};`,
    java
      ? `System.out.println(plain(a, n, ${p.hit}) + " " + sentinel(a, n, ${p.hit}) + " " + plain(a, n, ${p.miss}) + " " + sentinel(a, n, ${p.miss}));`
      : `std::cout << plain(a, n, ${p.hit}) << " " << sentinel(a, n, ${p.hit}) << " " << plain(a, n, ${p.miss}) << " " << sentinel(a, n, ${p.miss}) << std::endl;`,
  ];
  return java ? javaProg(lines, helper) : cppProg(lines, helper);
}

export const template: Template = {
  id: "tpl-sentinel-search",
  version: "1",
  nodeIds: ["algo.search.linear"],
  type: "output",
  subconcepts: ["linear-search-comparisons", "linear-search-steps"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 1913);
    const difficulty = difficultyOf(seed);
    const n = { easy: 5, medium: 7, hard: 9, exam_plus: 12 }[difficulty];
    const a = r.shuffle(Array.from({ length: 40 }, (_, x) => x + 1)).slice(0, n);
    const hit = a[r.int(1, n - 1)];
    const miss = r.int(41, 60);
    const p: P = { a, hit, miss };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["i < len(a)", "linear-search-comparisons"], ["!(i < n)", "linear-search-comparisons"], ["a + [x]", "linear-search-steps"], ["b[n] = x", "linear-search-steps"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `a = [${a.join(", ")}] (n = ${n}). Plain linear search counts two comparisons per step (i < n, then a[i] == x); the sentinel version appends x as a[n], counts only a[i] == x per step, and one final i < n check. The program prints plain and sentinel counts for x = ${hit}, then for x = ${miss}. What is printed?`,
      difficulty,
      watchedVars: ["i", "c"],
      code,
      lineTags,
      mutations: [
        { tag: "linear-count-wrong", whyWrong: "This output counts only the key comparisons in the plain loop. The bound test i < n runs on every step too, which is exactly the cost the sentinel removes.", code: mut("noBoundCount") },
        { tag: "sentinel-final-check-forgotten", whyWrong: "This output leaves out the sentinel version's final i < n test, which is needed to tell a real match from the sentinel.", code: mut("noFinalCheck") },
        { tag: "linear-early-exit-misplaced", whyWrong: "This output keeps a bound test in the sentinel loop. The sentinel guarantees the loop stops, so the per-step bound test is gone.", code: mut("sentinelBound") },
      ],
      explain: (answer) => `Plain: 2 comparisons per element checked, plus 1 for the final failed bound test when absent. Sentinel: 1 per element checked plus 1 final check. Output: ${answer}`,
    };
  },
};
