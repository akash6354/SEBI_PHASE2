/**
 * Complexity questions on constant factors vs growth order, by counting steps: A does c1·n² steps, B does
 * c2·n·⌈log2 n⌉, C does c3·n. The program counts each for a small n and a large n and prints which is the most
 * expensive at each. Wrong options are executed mutations: constants dropped (as if Big-O decided small inputs
 * too), n log n treated as growing faster than n², and the counts compared at the small n only.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "noConst" | "nlogFaster" | "smallOnly";
type P = { c1: number; c2: number; c3: number; small: number; big: number };

function program(lang: Lang, p: P, m: Mut): string {
  const k = (c: number) => (m === "noConst" ? 1 : c);
  const bigN = m === "smallOnly" ? "small" : "big";
  const bExpr = m === "nlogFaster" ? "n * n * lg" : `${k(p.c2)} * n * lg`;
  if (lang === "python") {
    return [
      "def cost(n):",
      "    lg = (n - 1).bit_length()",
      `    return {"A": ${k(p.c1)} * n * n, "B": ${bExpr}, "C": ${k(p.c3)} * n}`,
      "def worst(n):",
      "    c = cost(n)",
      "    return max(c, key=lambda name: c[name])",
      `small, big = ${p.small}, ${p.big}`,
      `print("small=" + worst(small), "big=" + worst(${bigN}))`,
    ].join("\n");
  }
  const java = lang === "java";
  const helper = [
    `${java ? "    static String" : "std::string"} worst(long n) {`,
    `${java ? "    " : ""}    long lg = 0; while ((1L << lg) < n) lg++;`,
    `${java ? "    " : ""}    long a = ${k(p.c1)} * n * n, b = ${bExpr}, c = ${k(p.c3)} * n;`,
    `${java ? "    " : ""}    if (a >= b && a >= c) return "A";`,
    `${java ? "    " : ""}    return b >= c ? "B" : "C";`,
    `${java ? "    " : ""}}`,
  ].join("\n");
  const lines = [`long small = ${p.small}, big = ${p.big};`, ...(java ? [] : ["(void)big; // unused when the small-n-only mutant prints"]), java ? `System.out.println("small=" + worst(small) + " big=" + worst(${bigN}));` : `std::cout << "small=" << worst(small) << " big=" << worst(${bigN}) << std::endl;`];
  return java ? javaProg(lines, helper) : cppProg(lines, helper, "#include <iostream>\n#include <string>");
}

export const template: Template = {
  id: "tpl-growth-crossover",
  version: "1",
  nodeIds: ["lang.complexity.asymptotic"],
  type: "complexity",
  subconcepts: ["dominant-term", "growth-order-ranking", "big-o-definition"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 5347);
    const difficulty = difficultyOf(seed);
    const c1 = r.int(1, 3), c2 = r.int(5, 20), c3 = r.int(60, 300);
    const small = r.int(4, 12), big = r.pick([1000, 2000, 5000, 10000]);
    const lg = (n: number) => Math.ceil(Math.log2(n));
    const worst = (n: number, f: (n: number) => [number, number, number]) => { const [a, b, c] = f(n); return a >= b && a >= c ? "A" : b >= c ? "B" : "A".replace("A", "C"); };
    const truthF = (n: number): [number, number, number] => [c1 * n * n, c2 * n * lg(n), c3 * n];
    if (worst(small, truthF) === "A" || worst(big, truthF) !== "A") return null; // the crossover must happen
    void difficulty;
    const p: P = { c1, c2, c3, small, big };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["* n * n", "dominant-term"], ["n * lg", "growth-order-ranking"], ["* n", "big-o-definition"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Algorithm A takes ${c1}·n² steps, B takes ${c2}·n·⌈log2 n⌉, and C takes ${c3}·n. The program computes each cost and prints which algorithm is the most expensive for n = ${small} and for n = ${big}. What is printed?`,
      difficulty: difficultyOf(seed),
      watchedVars: ["n"],
      code,
      lineTags,
      mutations: [
        { tag: "constant-factor-ignored", whyWrong: "This output drops the constant factors. Big-O describes growth for large n; at small n the constants decide which algorithm is most expensive.", code: mut("noConst") },
        { tag: "growth-order-wrong", whyWrong: "This output lets n log n grow like n². For large n, n² grows faster than n·log n, which grows faster than n.", code: mut("nlogFaster") },
        { tag: "big-o-is-worst-case", whyWrong: "This output answers the large-n question with the small-n costs. The ranking changes as n grows; the fastest-growing cost always wins eventually.", code: mut("smallOnly") },
      ],
      explain: (answer) => `At n = ${small}: A = ${c1 * small * small}, B = ${c2 * small * lg(small)}, C = ${c3 * small}. At n = ${big} the n² term dominates. Output: ${answer}`,
    };
  },
};
