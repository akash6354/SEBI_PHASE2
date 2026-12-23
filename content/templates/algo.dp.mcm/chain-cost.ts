/**
 * Output questions on matrix-chain multiplication. Matrix i is p[i-1] × p[i]; m[i][j] = min over k in [i, j) of
 * m[i][k] + m[k+1][j] + p[i-1]·p[k]·p[j], filled by increasing chain length. The program prints m[1][n], the
 * best first split k, and the left-to-right cost. Wrong options are executed mutations: the dimension term using
 * p[i] instead of p[i-1], the table filled row by row (reading cells not yet computed), and the last best split
 * kept on ties (<= instead of <).
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "dimsOff" | "rowOrder" | "lastTie" | "leftAsMin";
type P = { p: number[] };

function program(lang: Lang, v: P, m: Mut): string {
  const n = v.p.length - 1;
  const term = m === "dimsOff" ? "p[i] * p[k] * p[j]" : "p[i - 1] * p[k] * p[j]";
  const better = m === "lastTie" ? "<=" : "<";
  if (lang === "python") {
    const loops = m === "rowOrder"
      ? ["for i in range(1, n + 1):", "    for j in range(i + 1, n + 1):"]
      : ["for length in range(2, n + 1):", "    for i in range(1, n - length + 2):", "        j = i + length - 1"];
    const ind = m === "rowOrder" ? "        " : "        ";
    return [
      `p = [${v.p.join(", ")}]`,
      "n = len(p) - 1",
      "INF = float('inf')",
      "m = [[0] * (n + 1) for _ in range(n + 1)]",
      "s = [[0] * (n + 1) for _ in range(n + 1)]",
      ...loops,
      `${ind}m[i][j] = INF`,
      `${ind}for k in range(i, j):`,
      `${ind}    c = m[i][k] + m[k + 1][j] + ${term}`,
      `${ind}    if c ${better} m[i][j]:`,
      `${ind}        m[i][j], s[i][j] = c, k`,
      "left = 0",
      "for k in range(2, n + 1):",
      "    left += p[0] * p[k - 1] * p[k]",
      `print(f"min={${m === "leftAsMin" ? "left" : "m[1][n]"}} split={s[1][n]} leftToRight={left}")`,
    ].join("\n");
  }
  const java = lang === "java";
  const loops = m === "rowOrder"
    ? ["for (int i = 1; i <= n; i++) for (int j = i + 1; j <= n; j++) {"]
    : ["for (int len = 2; len <= n; len++) for (int i = 1; i + len - 1 <= n; i++) {", "    int j = i + len - 1;"];
  const lines = [
    java ? `long[] p = {${v.p.join(", ")}};` : `std::vector<long> p = {${v.p.join(", ")}};`,
    `int n = ${n};`,
    java ? "long[][] m = new long[n + 1][n + 1];" : "std::vector<std::vector<long>> m(n + 1, std::vector<long>(n + 1, 0));",
    java ? "int[][] s = new int[n + 1][n + 1];" : "std::vector<std::vector<int>> s(n + 1, std::vector<int>(n + 1, 0));",
    ...loops,
    "    m[i][j] = Long.MAX_VALUE;".replace("Long.MAX_VALUE", java ? "Long.MAX_VALUE" : "LONG_MAX"),
    `    for (int k = i; k < j; k++) { long c = m[i][k] + m[k + 1][j] + ${term}; if (c ${better} m[i][j]) { m[i][j] = c; s[i][j] = k; } }`,
    "}",
    "long left = 0;",
    "for (int k = 2; k <= n; k++) left += p[0] * p[k - 1] * p[k];",
    java ? `System.out.println("min=" + ${m === "leftAsMin" ? "left" : "m[1][n]"} + " split=" + s[1][n] + " leftToRight=" + left);` : `std::cout << "min=" << ${m === "leftAsMin" ? "left" : "m[1][n]"} << " split=" << s[1][n] << " leftToRight=" << left << std::endl;`,
  ];
  return java ? javaProg(lines) : cppProg(lines, "", "#include <climits>\n#include <iostream>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-mcm-cost",
  version: "1",
  nodeIds: ["algo.dp.mcm"],
  type: "output",
  subconcepts: ["mcm-recurrence", "mcm-dimensions-array", "mcm-table-diagonal-order", "mcm-parenthesization"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 5303);
    const difficulty = difficultyOf(seed);
    const n = { easy: 3, medium: 3, hard: 4, exam_plus: 4 }[difficulty];
    const p = Array.from({ length: n + 1 }, () => r.int(1, 8) * 5);
    const v: P = { p };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, v, null);
      lineTags[l] = tagLines(code[l]!, [["p[i - 1] * p[k] * p[j]", "mcm-recurrence"], ["n = len(p) - 1", "mcm-dimensions-array"], [`int n = ${n}`, "mcm-dimensions-array"], ["length in range(2", "mcm-table-diagonal-order"], ["int len = 2", "mcm-table-diagonal-order"], ["s[i][j]", "mcm-parenthesization"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, v, m)]));
    const dims = Array.from({ length: n }, (_, i) => `A${i + 1}: ${p[i]}×${p[i + 1]}`).join(", ");
    return {
      params: v,
      stem: `Matrices ${dims} (p = [${p.join(", ")}]). m[i][j] is the fewest scalar multiplications for A_i..A_j, filled by increasing chain length; s[i][j] keeps the first best split. The program prints m[1][${n}], s[1][${n}], and the cost of multiplying strictly left to right. What is printed?`,
      difficulty,
      watchedVars: ["m", "s"],
      code,
      lineTags,
      mutations: [
        { tag: "mcm-dims-off-by-one", whyWrong: "This table multiplies p[i]·p[k]·p[j]. Matrix i has p[i-1] rows, so the cost of joining A_i..A_k with A_{k+1}..A_j is p[i-1]·p[k]·p[j].", code: mut("dimsOff") },
        { tag: "mcm-fill-order", whyWrong: "This table is filled row by row, so m[k+1][j] is read before it has been computed (still 0). Shorter chains must be finished first: fill by increasing length.", code: mut("rowOrder") },
        { tag: "mcm-left-to-right", whyWrong: "This output reports the left-to-right order's cost as the minimum. The order of multiplication matters; the DP tries every split and usually finds a cheaper one.", code: mut("leftAsMin") },
        { tag: "mcm-split-wrong", whyWrong: "This output keeps the LAST split that reaches the minimum (<=). The table records the first best k (<), which changes s when two splits tie.", code: mut("lastTie") },
      ],
      explain: (answer) => `Each m[i][j] tries every split k, adding the two sub-chains and p[i-1]·p[k]·p[j] for the final product; the left-to-right cost is just one of those parenthesisations. Output: ${answer}`,
    };
  },
};
