/**
 * Output questions on the minimum-coins table best[0..T]: best[0] = 0; best[s] = 1 + min(best[s − c]) over coins
 * c <= s whose sub-amount is reachable; unreachable amounts stay at a sentinel and print as -1. The program prints
 * the whole table. Wrong options are executed mutations: unreachable sub-amounts used as if they cost 0, best[0]
 * set to 1, and the minimum taken over the first coin that fits only.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "unreachableZero" | "base1" | "firstCoin";
type P = { coins: number[]; T: number };

function program(lang: Lang, p: P, m: Mut): string {
  const INF = 99;
  const reach = m === "unreachableZero" ? "" : ` and best[s - c] < ${INF}`;
  if (lang === "python") {
    return [
      `coins, T = [${p.coins.join(", ")}], ${p.T}`,
      `best = [${m === "base1" ? 1 : 0}] + [${INF}] * T`,
      "for s in range(1, T + 1):",
      "    for c in coins:",
      `        if c <= s${reach}:`,
      `            best[s] = min(best[s], ${m === "unreachableZero" ? `(best[s - c] if best[s - c] < ${INF} else 0)` : "best[s - c]"} + 1)`,
      ...(m === "firstCoin" ? ["            break"] : []),
      `print(" ".join(str(b if b < ${INF} else -1) for b in best))`,
    ].join("\n");
  }
  const java = lang === "java";
  const mn = java ? "Math.min" : "std::min";
  const lines = [
    java ? `int[] coins = {${p.coins.join(", ")}};` : `std::vector<int> coins = {${p.coins.join(", ")}};`,
    `int T = ${p.T};`,
    java ? "int[] best = new int[T + 1];" : "std::vector<int> best(T + 1, 0);",
    `best[0] = ${m === "base1" ? 1 : 0};`,
    `for (int s = 1; s <= T; s++) { best[s] = ${INF}; for (int c : coins) if (c <= s${reach.replace(" and ", " && ")}) { best[s] = ${mn}(best[s], ${m === "unreachableZero" ? `(best[s - c] < ${INF} ? best[s - c] : 0)` : "best[s - c]"} + 1);${m === "firstCoin" ? " break;" : ""} } }`,
    java ? "StringBuilder out = new StringBuilder();" : "std::string out;",
    `for (int s = 0; s <= T; s++) ${java ? `out.append(s > 0 ? " " : "").append(best[s] < ${INF} ? best[s] : -1);` : `out += (s > 0 ? " " : "") + std::to_string(best[s] < ${INF} ? best[s] : -1);`}`,
    java ? "System.out.println(out);" : "std::cout << out << std::endl;",
  ];
  return java ? javaProg(lines) : cppProg(lines, "", "#include <algorithm>\n#include <iostream>\n#include <string>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-coin-min-table",
  version: "1",
  nodeIds: ["algo.dp.coin-change"],
  type: "output",
  subconcepts: ["min-coins-dp", "coin-unreachable"],
  languages: LANGS3,
  seeds: 100, // about 45% of the seeds separate all three mutants
  generate(seed) {
    const r = prng(seed + 6871);
    const difficulty = difficultyOf(seed);
    const coins = r.pick([[2, 5], [3, 5], [3, 4], [2, 7], [4, 5], [3, 7], [2, 3, 7], [4, 6, 9]]);
    const T = r.int(7, { easy: 8, medium: 10, hard: 12, exam_plus: 14 }[difficulty]);
    const p: P = { coins, T };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["best[s - c] + 1", "min-coins-dp"], ["else -1", "coin-unreachable"], [": -1", "coin-unreachable"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Coins {${coins.join(", ")}} (no 1), amounts 0..${T}. best[0] = 0; best[s] = 1 + the smallest best[s − c] over coins c <= s whose amount s − c is reachable; unreachable amounts print as -1. What table does the program print?`,
      difficulty,
      watchedVars: ["best", "s", "c"],
      code,
      lineTags,
      mutations: [
        { tag: "coin-unreachable-mishandled", whyWrong: "This table builds on unreachable sub-amounts as if they cost nothing. An amount reachable only through an unreachable one is itself unreachable.", code: mut("unreachableZero") },
        { tag: "coin-ways-base-zero", whyWrong: "This table starts with best[0] = 1, so every count is one too high. Making 0 needs no coins.", code: mut("base1") },
        { tag: "coin-update-wrong", whyWrong: "This table stops at the first coin that fits instead of trying all of them. The minimum must compare every last coin.", code: mut("firstCoin") },
      ],
      explain: (answer) => `Each amount takes the best of "one coin c plus the best way to make s − c", over all coins whose remainder is reachable. Output: ${answer}`,
    };
  },
};
