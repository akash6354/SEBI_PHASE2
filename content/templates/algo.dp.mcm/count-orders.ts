/**
 * Output questions on how many ways a chain of n matrices can be fully parenthesised: ways[1] = 1 and
 * ways[n] = Σ_{k=1}^{n−1} ways[k]·ways[n−k] (the top split after the k-th matrix) — the Catalan numbers. The
 * program prints ways[1..n]. Wrong options are executed mutations: the right side's size off by one, the two
 * sides added instead of multiplied, and ways[1] = 0.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "kToN" | "added" | "base0";
type P = { n: number };

function program(lang: Lang, p: P, m: Mut): string {
  const op = m === "added" ? "+" : "*";
  const base = m === "base0" ? 0 : 1;
  if (lang === "python") {
    return [
      `n = ${p.n}`,
      "ways = [0] * (n + 1)",
      `ways[1] = ${base}`,
      "for t in range(2, n + 1):",
      `    ways[t] = sum(ways[k] ${op} ways[t - k${m === "kToN" ? " - 1" : ""}] for k in range(1, t))`,
      'print(" ".join(map(str, ways[1:])))',
    ].join("\n");
  }
  const java = lang === "java";
  const lines = [
    `int n = ${p.n};`,
    java ? "long[] ways = new long[n + 1];" : "std::vector<long> ways(n + 1, 0);",
    `ways[1] = ${base};`,
    `for (int t = 2; t <= n; t++) for (int k = 1; k < t; k++) ways[t] += ways[k] ${op} ways[t - k${m === "kToN" ? " - 1" : ""}];`,
    java ? "StringBuilder s = new StringBuilder();" : "std::string s;",
    `for (int t = 1; t <= n; t++) ${java ? 's.append(t > 1 ? " " : "").append(ways[t]);' : 's += (t > 1 ? " " : "") + std::to_string(ways[t]);'}`,
    java ? "System.out.println(s);" : "std::cout << s << std::endl;",
  ];
  return java ? javaProg(lines) : cppProg(lines, "", "#include <iostream>\n#include <string>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-mcm-count-orders",
  version: "1",
  nodeIds: ["algo.dp.mcm"],
  type: "output",
  subconcepts: ["mcm-parenthesization", "mcm-recurrence"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    void prng;
    const difficulty = difficultyOf(seed);
    const n = { easy: 4, medium: 5, hard: 6, exam_plus: 7 }[difficulty] + (seed % 7 === 0 ? 2 : seed % 5 === 0 ? 1 : 0);
    const p: P = { n };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["ways[k] * ways[t - k]", "mcm-recurrence"], ["ways[1] = 1", "mcm-parenthesization"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `ways[t] counts the full parenthesisations of a chain of t matrices: ways[1] = 1, and ways[t] sums, over the position k = 1..t−1 of the outermost split, ways[k] × ways[t − k]. What does the program print for ways[1..${n}]?`,
      difficulty,
      watchedVars: ["ways", "t", "k"],
      code,
      lineTags,
      mutations: [
        { tag: "mcm-split-wrong", whyWrong: "This output gives the right side t − k − 1 matrices. A split after the k-th matrix leaves exactly t − k on the right.", code: mut("kToN") },
        { tag: "mcm-recurrence-added", whyWrong: "This output adds the counts of the two sides. Every way of bracketing the left part combines with every way of bracketing the right part, so they multiply.", code: mut("added") },
        { tag: "mcm-dims-off-by-one", whyWrong: "This output starts from ways[1] = 0, so every count stays 0. A single matrix needs no brackets: exactly one way.", code: mut("base0") },
      ],
      explain: (answer) => `These are the Catalan numbers C(t − 1): 1, 1, 2, 5, 14, 42, ... Output: ${answer}`,
    };
  },
};
