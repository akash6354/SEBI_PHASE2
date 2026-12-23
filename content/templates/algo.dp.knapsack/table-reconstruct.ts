/**
 * Output questions on 0/1 knapsack with a 2-D table and reconstruction: dp[i][c] = max(dp[i−1][c],
 * dp[i−1][c−w] + v); walking back from (n, W), item i was taken exactly when dp[i][c] != dp[i−1][c]. The program
 * prints the best value and the items chosen (1-based, in order). Wrong options are executed mutations: the take
 * case reading the same row (dp[i][c − w], an item reused), reconstruction comparing with the row below's
 * neighbour instead, and the best value read from dp[n][W − 1].
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "sameRow" | "reconWrong" | "capMinusOne";
type P = { w: number[]; v: number[]; W: number };

function program(lang: Lang, p: P, m: Mut): string {
  const n = p.w.length;
  const takeRow = m === "sameRow" ? "i" : "i - 1";
  const reconTest = m === "reconWrong" ? "dp[i][c] != dp[i][c - 1]" : "dp[i][c] != dp[i - 1][c]";
  const bestCell = m === "capMinusOne" ? "dp[n][W - 1]" : "dp[n][W]";
  if (lang === "python") {
    return [
      `w, v, W = [${p.w.join(", ")}], [${p.v.join(", ")}], ${p.W}`,
      "n = len(w)",
      "dp = [[0] * (W + 1) for _ in range(n + 1)]",
      "for i in range(1, n + 1):",
      "    for c in range(W + 1):",
      "        dp[i][c] = dp[i - 1][c]",
      "        if w[i - 1] <= c:",
      `            dp[i][c] = max(dp[i][c], dp[${takeRow}][c - w[i - 1]] + v[i - 1])`,
      "c, items = W, []",
      "for i in range(n, 0, -1):",
      `        if c > 0 and ${reconTest}:`.replace("        if", "    if"),
      "        items.append(i)",
      "        c -= w[i - 1]",
      `print(${bestCell}, sorted(items))`,
    ].join("\n");
  }
  const java = lang === "java";
  const lines = [
    java ? `int[] w = {${p.w.join(", ")}}, v = {${p.v.join(", ")}};` : `std::vector<int> w = {${p.w.join(", ")}}, v = {${p.v.join(", ")}};`,
    `int W = ${p.W}, n = ${n};`,
    java ? "int[][] dp = new int[n + 1][W + 1];" : "std::vector<std::vector<int>> dp(n + 1, std::vector<int>(W + 1, 0));",
    `for (int i = 1; i <= n; i++) for (int c = 0; c <= W; c++) { dp[i][c] = dp[i - 1][c]; if (w[i - 1] <= c) dp[i][c] = ${java ? "Math.max" : "std::max"}(dp[i][c], dp[${takeRow}][c - w[i - 1]] + v[i - 1]); }`,
    java ? "List<Integer> items = new ArrayList<>();" : "std::vector<int> items;",
    `for (int i = n, c = W; i >= 1; i--) if (c > 0 && ${reconTest}) { items.${java ? "add(0, i)" : "insert(items.begin(), i)"}; c -= w[i - 1]; }`,
    java ? "System.out.println(" + bestCell + ' + " " + items);' : "std::string s = \"[\"; for (std::size_t q = 0; q < items.size(); q++) s += (q ? \", \" : \"\") + std::to_string(items[q]); s += \"]\";",
    ...(java ? [] : [`std::cout << ${bestCell} << " " << s << std::endl;`]),
  ];
  return java ? javaProg(lines, "", "import java.util.ArrayList;\nimport java.util.List;") : cppProg(lines, "", "#include <algorithm>\n#include <iostream>\n#include <string>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-knapsack-reconstruct",
  version: "1",
  nodeIds: ["algo.dp.knapsack"],
  type: "output",
  subconcepts: ["knapsack-reconstruct", "knapsack-recurrence", "knapsack-table-fill"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 7297);
    const difficulty = difficultyOf(seed);
    const n = { easy: 3, medium: 4, hard: 4, exam_plus: 5 }[difficulty];
    const w = Array.from({ length: n }, () => r.int(1, 5));
    const v = Array.from({ length: n }, () => r.int(2, 15));
    const W = r.int(5, 10);
    if (w.reduce((a, b) => a + b, 0) <= W) return null;
    const p: P = { w, v, W };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["dp[i - 1][c - w[i - 1]]", "knapsack-recurrence"], ["dp[i][c] = dp[i - 1][c]", "knapsack-table-fill"], ["!= dp[i - 1][c]", "knapsack-reconstruct"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `0/1 knapsack: weights ${w.join(", ")}, values ${v.join(", ")}, capacity ${W}. A 2-D table dp[i][c] is filled; then, walking back from (n, W), item i is taken when dp[i][c] differs from dp[i − 1][c]. The program prints the best value and the chosen items (1-based, ascending). What is printed?`,
      difficulty,
      watchedVars: ["dp", "c", "items"],
      code,
      lineTags,
      mutations: [
        { tag: "knap-item-reused", whyWrong: "This table takes dp[i][c − w] from the SAME row, which may already include item i, so items get reused. 0/1 knapsack builds on row i − 1.", code: mut("sameRow") },
        { tag: "knap-reconstruct-wrong", whyWrong: "This reconstruction compares dp[i][c] with dp[i][c − 1]. An item was taken exactly when including it changed the value, i.e. dp[i][c] != dp[i − 1][c].", code: mut("reconWrong") },
        { tag: "knap-capacity-ignored", whyWrong: `This output reads dp[n][${W - 1}]. The best value for capacity ${W} is in column ${W}.`, code: mut("capMinusOne") },
      ],
      explain: (answer) => `Each cell keeps the better of skipping item i and taking it on top of row i − 1; walking back, a value change between rows marks an item taken. Output: ${answer}`,
    };
  },
};
