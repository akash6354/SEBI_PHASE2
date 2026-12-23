/**
 * Output questions on when greedy coin change fails. The program takes the largest coin that fits, repeatedly
 * (printing the picks), and computes the true minimum with DP. On a non-canonical system the two differ.
 * Wrong options are executed mutations: the greedy count reported as the optimum, coins tried smallest first,
 * and each coin used at most once by the greedy loop.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "dpIsGreedy" | "smallFirst" | "onceEach";
type P = { coins: number[]; T: number };

function program(lang: Lang, p: P, m: Mut): string {
  if (lang === "python") {
    const order = m === "smallFirst" ? "sorted(coins)" : "sorted(coins, reverse=True)";
    const take = m === "onceEach" ? ["    if c <= left:", "        picks.append(c)", "        left -= c"] : ["    while c <= left:", "        picks.append(c)", "        left -= c"];
    return [
      `coins, T = [${p.coins.join(", ")}], ${p.T}`,
      "picks, left = [], T",
      `for c in ${order}:`,
      ...take,
      "best = [0] + [10 ** 6] * T",
      "for s in range(1, T + 1):",
      "    for c in coins:",
      "        if c <= s:",
      "            best[s] = min(best[s], best[s - c] + 1)",
      `opt = ${m === "dpIsGreedy" ? "len(picks)" : "best[T]"}`,
      'print("+".join(map(str, picks)) + ("" if left == 0 else "+?"), len(picks), opt)',
    ].join("\n");
  }
  const java = lang === "java";
  const sort = java ? "int[] cs = coins.clone(); Arrays.sort(cs);" : "std::vector<int> cs = coins; std::sort(cs.begin(), cs.end());";
  const len = java ? "cs.length" : "(int) cs.size()";
  const loop = m === "smallFirst" ? `for (int k = 0; k < ${len}; k++)` : `for (int k = ${len} - 1; k >= 0; k--)`;
  const take = m === "onceEach" ? "if (cs[k] <= left) { picks.add(cs[k]); left -= cs[k]; }" : "while (cs[k] <= left) { picks.add(cs[k]); left -= cs[k]; }";
  const lines = [
    java ? `int[] coins = {${p.coins.join(", ")}};` : `std::vector<int> coins = {${p.coins.join(", ")}};`,
    `int T = ${p.T}, left = T;`,
    sort,
    java ? "List<Integer> picks = new ArrayList<>();" : "std::vector<int> picks;",
    `${loop} ${java ? take : take.replace(/picks\.add/g, "picks.push_back")}`,
    java ? "int[] best = new int[T + 1];" : "std::vector<int> best(T + 1, 0);",
    "for (int s = 1; s <= T; s++) { best[s] = 1000000; for (int c : coins) if (c <= s && best[s - c] + 1 < best[s]) best[s] = best[s - c] + 1; }",
    `int opt = ${m === "dpIsGreedy" ? (java ? "picks.size()" : "(int) picks.size()") : "best[T]"};`,
    java ? "StringBuilder s = new StringBuilder();" : "std::string s;",
    `for (int x : picks) ${java ? 's.append(s.length() > 0 ? "+" : "").append(x);' : 's += (s.empty() ? "" : "+") + std::to_string(x);'}`,
    java ? 'System.out.println(s + (left == 0 ? "" : "+?") + " " + picks.size() + " " + opt);' : 'std::cout << s << (left == 0 ? "" : "+?") << " " << picks.size() << " " << opt << std::endl;',
  ];
  return java ? javaProg(lines, "", "import java.util.ArrayList;\nimport java.util.Arrays;\nimport java.util.List;") : cppProg(lines, "", "#include <algorithm>\n#include <iostream>\n#include <string>\n#include <vector>");
}

const SYSTEMS = [[1, 3, 4], [1, 5, 6], [1, 4, 6], [1, 6, 9], [1, 7, 10], [1, 5, 8], [1, 3, 7, 9], [1, 4, 5], [1, 6, 10]];

export const template: Template = {
  id: "tpl-greedy-vs-dp-coins",
  version: "1",
  nodeIds: ["algo.greedy.coin-change"],
  type: "output",
  subconcepts: ["greedy-coins", "canonical-coin-system", "greedy-coin-counterexample"],
  languages: LANGS3,
  seeds: 200, // about a fifth of the seeds separate all three mutants
  generate(seed) {
    const r = prng(seed + 3307);
    const difficulty = difficultyOf(seed);
    const coins = r.pick(SYSTEMS);
    const T = r.int(6, { easy: 12, medium: 14, hard: 16, exam_plus: 18 }[difficulty]);
    const p: P = { coins, T };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["while c <= left", "greedy-coins"], ["while (cs[k] <= left)", "greedy-coins"], ["best[s - c] + 1", "canonical-coin-system"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Coins {${coins.join(", ")}}, amount ${T}. Greedy repeatedly takes the largest coin that fits (its picks and count are printed); then the true minimum number of coins is computed by DP. What is printed?`,
      difficulty,
      watchedVars: ["left", "picks", "best"],
      code,
      lineTags,
      mutations: [
        { tag: "greedy-coin-misapplied", whyWrong: "This output assumes greedy is optimal, so it reports the greedy count as the minimum. For this coin system greedy is not always optimal; the DP checks every last coin.", code: mut("dpIsGreedy") },
        { tag: "greedy-coin-order", whyWrong: "This output tries the smallest coin first. Greedy coin change starts from the largest coin.", code: mut("smallFirst") },
        { tag: "greedy-coin-reuse", whyWrong: "This output takes each coin at most once. The supply is unlimited, so greedy keeps taking the same coin while it fits.", code: mut("onceEach") },
      ],
      explain: (answer) => `Greedy takes the largest coin while it fits; the DP best[s] = min(best[s − c] + 1) finds the true minimum, which can be smaller for a non-canonical system like {${coins.join(", ")}}. Output: ${answer}`,
    };
  },
};
