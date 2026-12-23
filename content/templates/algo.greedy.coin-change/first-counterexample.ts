/**
 * Output questions on testing whether a coin system is canonical (greedy always optimal): for every amount
 * 1..limit compare the greedy count with the DP minimum and report the first amount where greedy uses more coins,
 * or "canonical". Wrong options are executed mutations: greedy compared with itself (always "canonical"), the
 * comparison made with <= (counting ties as failures), and the greedy count taken smallest coin first.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "selfCompare" | "tiesFail" | "smallFirst";
type P = { coins: number[]; limit: number };

function program(lang: Lang, p: P, m: Mut): string {
  const fail = m === "tiesFail" ? "g >= best" : m === "selfCompare" ? "g > g2" : "g > best";
  const start = 1;
  if (lang === "python") {
    return [
      `coins, limit = [${p.coins.join(", ")}], ${p.limit}`,
      "dp = [0] + [10 ** 9] * limit",
      "for s in range(1, limit + 1):",
      "    dp[s] = min(dp[s - c] + 1 for c in coins if c <= s)",
      'found = "canonical"',
      `for s in range(${start}, limit + 1):`,
      "    left, g = s, 0",
      `    for c in sorted(coins${m === "smallFirst" ? "" : ", reverse=True"}):`,
      "        g += left // c",
      "        left %= c",
      "    best, g2 = dp[s], g",
      `    if ${fail}:`,
      '        found = f"{s}: greedy {g} vs {best}"',
      "        break",
      "print(found)",
    ].join("\n");
  }
  const java = lang === "java";
  const lines = [
    java ? `int[] coins = {${p.coins.join(", ")}};` : `std::vector<int> coins = {${p.coins.join(", ")}};`,
    `int limit = ${p.limit};`,
    java ? "int[] dp = new int[limit + 1];" : "std::vector<int> dp(limit + 1, 0);",
    "for (int s = 1; s <= limit; s++) { dp[s] = 1000000000; for (int c : coins) if (c <= s && dp[s - c] + 1 < dp[s]) dp[s] = dp[s - c] + 1; }",
    java ? "int[] desc = coins.clone(); Arrays.sort(desc);" : "std::vector<int> desc = coins; std::sort(desc.begin(), desc.end());",
    java ? 'String found = "canonical";' : 'std::string found = "canonical";',
    `for (int s = ${start}; s <= limit; s++) {`,
    `    int left = s, g = 0;`,
    m === "smallFirst" ? `    for (int q = 0; q < ${java ? "desc.length" : "(int) desc.size()"}; q++) { g += left / desc[q]; left %= desc[q]; }` : `    for (int q = ${java ? "desc.length" : "(int) desc.size()"} - 1; q >= 0; q--) { g += left / desc[q]; left %= desc[q]; }`,
    `    int best = dp[s]${m === "selfCompare" ? ", g2 = g" : ""};`,
    `    if (${fail}) { found = ${java ? 's + ": greedy " + g + " vs " + best' : 'std::to_string(s) + ": greedy " + std::to_string(g) + " vs " + std::to_string(best)'}; break; }`,
    "}",
    java ? "System.out.println(found);" : "std::cout << found << std::endl;",
  ].filter(Boolean);
  return java ? javaProg(lines, "", "import java.util.Arrays;") : cppProg(lines, "", "#include <algorithm>\n#include <iostream>\n#include <string>\n#include <vector>");
}

const SYSTEMS = [[1, 3, 4], [1, 5, 6], [1, 4, 6], [1, 6, 9], [1, 7, 10], [1, 5, 8], [1, 4, 5], [1, 6, 10], [1, 3, 7, 9], [1, 4, 7, 10], [1, 2, 6, 7]];

export const template: Template = {
  id: "tpl-coin-first-counterexample",
  version: "1",
  nodeIds: ["algo.greedy.coin-change"],
  type: "output",
  subconcepts: ["canonical-coin-system", "greedy-coin-counterexample"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 3923);
    const difficulty = difficultyOf(seed);
    const coins = r.pick(SYSTEMS);
    const limit = r.int(15, { easy: 20, medium: 25, hard: 30, exam_plus: 40 }[difficulty]);
    const p: P = { coins, limit };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["g > best", "greedy-coin-counterexample"], ["dp[s - c] + 1", "canonical-coin-system"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Coins {${coins.join(", ")}}. For every amount 1..${limit} the program compares the greedy coin count (largest coin first) with the true minimum from DP, and prints the first amount where greedy uses more coins (with both counts), or "canonical" if there is none. What is printed?`,
      difficulty,
      watchedVars: ["s", "g", "best"],
      code,
      lineTags,
      mutations: [
        { tag: "greedy-coin-misapplied", whyWrong: "This output never finds a failure because greedy is compared with itself. Whether greedy is optimal depends on the coin system; it must be checked against the true minimum.", code: mut("selfCompare") },
        { tag: "greedy-tie-counted-as-failure", whyWrong: "This output treats an equal count as a failure. Greedy fails only when it needs MORE coins than the optimum.", code: mut("tiesFail") },
        { tag: "greedy-coin-order", whyWrong: "This output runs the greedy count from the SMALLEST coin, which fails almost at once. Greedy coin change takes the largest coin that fits.", code: mut("smallFirst") },
      ],
      explain: (answer) => `Greedy is optimal for every amount only in a canonical system; the first amount where it needs more coins than the DP minimum is the smallest counterexample. Output: ${answer}`,
    };
  },
};
