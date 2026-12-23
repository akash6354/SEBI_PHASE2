/**
 * Compute questions on when a greedy choice fails: choose non-adjacent elements with the largest total. Greedy
 * repeatedly takes the largest remaining element and blocks its neighbours; DP uses best[i] = max(best[i − 1],
 * best[i − 2] + a[i]). The program prints both totals. Wrong options are executed mutations: the greedy total
 * reported as optimal, the DP without the "skip" option, and the answer read one index early.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "greedyIsBest" | "noSkip" | "secondLast" | "adjacent";
type P = { a: number[] };

function program(lang: Lang, p: P, m: Mut): string {
  if (lang === "python") {
    const best = m === "greedyIsBest" ? "g" : m === "secondLast" ? "dp[-2]" : "dp[-1]";
    return [
      `a = [${p.a.join(", ")}]`,
      "n = len(a)",
      "free, g = [True] * n, 0",
      "for i in sorted(range(n), key=lambda i: -a[i]):",
      "    if free[i]:",
      "        g += a[i]",
      "        for j in (i - 1, i, i + 1):",
      "            if 0 <= j < n:",
      "                free[j] = False",
      "dp = [0] * n",
      "for i in range(n):",
      `    take = a[i] + (dp[i - ${m === "adjacent" ? 1 : 2}] if i >= ${m === "adjacent" ? 1 : 2} else 0)`,
      `    dp[i] = ${m === "noSkip" ? "take" : "max(dp[i - 1] if i >= 1 else 0, take)"}`,
      `print("greedy=" + str(g), "best=" + str(${best}))`,
    ].join("\n");
  }
  const java = lang === "java";
  const n = p.a.length;
  const mx = java ? "Math.max" : "std::max";
  const best = m === "greedyIsBest" ? "g" : m === "secondLast" ? `dp[${n - 2}]` : `dp[${n - 1}]`;
  const lines = [
    java ? `int[] a = {${p.a.join(", ")}};` : `std::vector<int> a = {${p.a.join(", ")}};`,
    `int n = ${n}, g = 0;`,
    java ? "boolean[] avail = new boolean[n]; Arrays.fill(avail, true);" : "std::vector<bool> avail(n, true);",
    java ? "Integer[] order = new Integer[n]; for (int i = 0; i < n; i++) order[i] = i;" : "std::vector<int> order(n); for (int i = 0; i < n; i++) order[i] = i;",
    java ? "Arrays.sort(order, (x, y) -> a[y] - a[x]);" : "std::stable_sort(order.begin(), order.end(), [&](int x, int y) { return a[x] > a[y]; });",
    "for (int i : order) if (avail[i]) { g += a[i]; for (int j = i - 1; j <= i + 1; j++) if (j >= 0 && j < n) avail[j] = false; }",
    java ? "int[] dp = new int[n];" : "std::vector<int> dp(n, 0);",
    `for (int i = 0; i < n; i++) { int take = a[i] + (i >= ${m === "adjacent" ? 1 : 2} ? dp[i - ${m === "adjacent" ? 1 : 2}] : 0); dp[i] = ${m === "noSkip" ? "take" : `${mx}(i >= 1 ? dp[i - 1] : 0, take)`}; }`,
    java ? `System.out.println("greedy=" + g + " best=" + ${best});` : `std::cout << "greedy=" << g << " best=" << ${best} << std::endl;`,
  ];
  return java ? javaProg(lines, "", "import java.util.Arrays;") : cppProg(lines, "", "#include <algorithm>\n#include <iostream>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-greedy-vs-dp-nonadjacent",
  version: "1",
  nodeIds: ["algo.greedy.paradigm"],
  type: "compute",
  subconcepts: ["greedy-choice-property", "greedy-counterexample"],
  languages: LANGS3,
  seeds: 100, // the greedy-fails filter keeps about 40% of the seeds
  generate(seed) {
    const r = prng(seed + 6553);
    const difficulty = difficultyOf(seed);
    const n = { easy: 4, medium: 5, hard: 6, exam_plus: 7 }[difficulty];
    // a trap: the largest value M sits between two neighbours whose sum beats it, so greedy's first pick is wrong
    const a = r.shuffle(Array.from({ length: 7 }, (_, x) => x + 3)).slice(0, n); // 3..9, leaving 1 and 2 for the trap
    const t = r.int(1, n - 2), x = r.int(10, 15), y = r.int(10, 15);
    a[t - 1] = x; a[t + 1] = y === x ? y + 1 : y; a[t] = x + a[t + 1] - r.int(3, 6);
    if (t - 2 >= 0) a[t - 2] = 1; // keep greedy from making up the loss two places out
    if (t + 2 < n) a[t + 2] = 2;
    if (new Set(a).size < n) return null; // distinct values: no greedy ties
    // simulate: keep only arrays where greedy is NOT optimal and every distractor differs
    const free = Array(n).fill(true);
    let g = 0;
    for (const i of [...a.keys()].sort((x, y) => a[y] - a[x])) if (free[i]) { g += a[i]; for (const j of [i - 1, i, i + 1]) if (j >= 0 && j < n) free[j] = false; }
    const dp: number[] = [], ns: number[] = [];
    for (let i = 0; i < n; i++) { const take = a[i] + (i >= 2 ? dp[i - 2] : 0); dp[i] = Math.max(i >= 1 ? dp[i - 1] : 0, take); ns[i] = a[i] + (i >= 2 ? ns[i - 2] : 0); }
    const best = dp[n - 1];
    const total = a.reduce((u, v) => u + v, 0);
    if (g === best || new Set([g, ns[n - 1], dp[n - 2], total].filter((v) => v !== best)).size < 3) return null;
    const p: P = { a };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["-a[i]", "greedy-choice-property"], ["a[y] - a[x]", "greedy-choice-property"], ["a[x] > a[y]", "greedy-choice-property"], ["take", "greedy-counterexample"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Choose elements of [${a.join(", ")}] with no two adjacent, maximising the total. Greedy takes the largest remaining element and blocks its neighbours; DP uses best[i] = max(best[i−1], best[i−2] + a[i]). The program prints both totals. What is printed?`,
      difficulty,
      watchedVars: ["g", "dp"],
      code,
      lineTags,
      mutations: [
        { tag: "greedy-dp-confused", whyWrong: "This output assumes the greedy total is the best possible. Taking the largest element can block two neighbours worth more together; this problem lacks the greedy-choice property, so DP is needed.", code: mut("greedyIsBest") },
        { tag: "nonadjacent-dp-skip-missed", whyWrong: "This DP always takes a[i] (best[i] = best[i−2] + a[i]) and never considers skipping it.", code: mut("noSkip") },
        { tag: "nonadjacent-rule-ignored", whyWrong: "This DP adds a[i] to best[i − 1], which may already include a[i − 1]: neighbours get picked together. Taking a[i] must build on best[i − 2].", code: mut("adjacent") },
        { tag: "off-by-one-bound", whyWrong: "This output reads best[n − 2], the optimum for all but the last element. The answer for the whole array is best[n − 1].", code: mut("secondLast") },
      ],
      explain: (answer) => `Greedy gets ${g}; the DP considers both taking and skipping each element and finds ${best}. Output: ${answer}`,
    };
  },
};
