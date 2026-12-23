/**
 * Output questions on coin change. ways[s] counts combinations (coins in the OUTER loop, sums inner, ways[0] = 1);
 * best[s] is the fewest coins (unreachable stays at a sentinel and prints -1).
 * Wrong options are executed mutations: the loops swapped (orderings counted as different), ways[0] = 0,
 * the sum loop run downwards (each coin used at most once), and a greedy largest-coin-first count.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "perm" | "base0" | "once" | "greedy";
type P = { coins: number[]; T: number };

function program(lang: Lang, p: P, m: Mut): string {
  const { coins, T } = p;
  const BIG = 1000;
  if (lang === "python") {
    const waysLoop = m === "perm"
      ? ["for s in range(1, T + 1):", "    for c in coins:", "        if c <= s:", "            ways[s] += ways[s - c]"]
      : m === "once"
        ? ["for c in coins:", "    for s in range(T, c - 1, -1):", "        ways[s] += ways[s - c]"]
        : ["for c in coins:", "    for s in range(c, T + 1):", "        ways[s] += ways[s - c]"];
    const minPart = m === "greedy"
      ? ["left, used = T, 0", "for c in sorted(coins, reverse=True):", "    used += left // c", "    left %= c", "best_t = used if left == 0 else -1"]
      : [`best = [0] + [${BIG}] * T`, "for s in range(1, T + 1):", "    for c in coins:", "        if c <= s and best[s - c] + 1 < best[s]:", "            best[s] = best[s - c] + 1", `best_t = best[T] if best[T] < ${BIG} else -1`];
    return [`coins, T = [${coins.join(", ")}], ${T}`, "ways = [0] * (T + 1)", `ways[0] = ${m === "base0" ? 0 : 1}`, ...waysLoop, ...minPart, 'print(f"ways={ways[T]} min={best_t}")'].join("\n");
  }
  const java = lang === "java";
  const arr = java ? `int[] coins = {${coins.join(", ")}};` : `std::vector<int> coins = {${coins.join(", ")}};`;
  const tbl = (n: string, init: string) => (java ? `long[] ${n} = new long[T + 1];${init}` : `std::vector<long> ${n}(T + 1, 0);${init}`);
  const each = java ? "for (int c : coins)" : "for (int c : coins)";
  const waysLoop = m === "perm"
    ? [`for (int s = 1; s <= T; s++) ${each} if (c <= s) ways[s] += ways[s - c];`]
    : m === "once"
      ? [`${each} for (int s = T; s >= c; s--) ways[s] += ways[s - c];`]
      : [`${each} for (int s = c; s <= T; s++) ways[s] += ways[s - c];`];
  const sorted = java ? "int[] desc = coins.clone(); java.util.Arrays.sort(desc);" : "std::vector<int> desc = coins; std::sort(desc.begin(), desc.end());";
  const minPart = m === "greedy"
    ? [sorted, "long left = T, used = 0;", `for (int k = ${java ? "desc.length" : "(int) desc.size()"} - 1; k >= 0; k--) { used += left / desc[k]; left %= desc[k]; }`, "long bestT = left == 0 ? used : -1;"]
    : [tbl("best", ""), `for (int s = 1; s <= T; s++) best[s] = ${BIG};`, `for (int s = 1; s <= T; s++) ${each} if (c <= s && best[s - c] + 1 < best[s]) best[s] = best[s - c] + 1;`, `long bestT = best[T] < ${BIG} ? best[T] : -1;`];
  const lines = [arr, `int T = ${T};`, tbl("ways", ""), `ways[0] = ${m === "base0" ? 0 : 1};`, ...waysLoop, ...minPart,
    java ? 'System.out.println("ways=" + ways[T] + " min=" + bestT);' : 'std::cout << "ways=" << ways[T] << " min=" << bestT << std::endl;'];
  return java ? javaProg(lines) : cppProg(lines, "", "#include <algorithm>\n#include <iostream>\n#include <vector>");
}

const SYSTEMS = [[1, 3, 4], [1, 5, 6], [1, 4, 6], [1, 6, 9], [1, 7, 10], [1, 5, 8], [1, 4, 5], [1, 6, 10], [2, 5, 6], [3, 4, 7]];

export const template: Template = {
  id: "tpl-coin-ways-min",
  version: "1",
  nodeIds: ["algo.dp.coin-change"],
  type: "output",
  subconcepts: ["coin-ways-combinations", "coin-ways-loop-order", "min-coins-dp", "coin-unreachable"],
  languages: LANGS3,
  seeds: 240, // the greedy-fails filter keeps a minority of the seeds
  generate(seed) {
    const r = prng(seed + 3571);
    const difficulty = difficultyOf(seed);
    const coins = r.pick(SYSTEMS);
    const T = { easy: r.int(5, 7), medium: r.int(7, 9), hard: r.int(9, 11), exam_plus: r.int(10, 12) }[difficulty];
    // keep amounts where greedy (largest coin first) is not optimal, so the greedy mutant is a real distractor
    const best = [0, ...Array(T).fill(1e9)];
    for (let x = 1; x <= T; x++) for (const c of coins) if (c <= x) best[x] = Math.min(best[x], best[x - c] + 1);
    let left = T, used = 0;
    for (const c of [...coins].sort((a, b) => b - a)) { used += Math.floor(left / c); left %= c; }
    const greedy = left === 0 ? used : -1;
    if (greedy === (best[T] < 1e9 ? best[T] : -1)) return null;
    const p: P = { coins, T };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["ways[0] = 1", "coin-ways-combinations"], ["ways[s] += ways[s - c]", "coin-ways-loop-order"], ["best[s - c] + 1", "min-coins-dp"], ["-1", "coin-unreachable"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Coins {${coins.join(", ")}} (unlimited supply), target ${T}. ways counts combinations with coins in the outer loop; min is the fewest coins (-1 if impossible). What is printed?`,
      difficulty,
      watchedVars: ["ways", "best"],
      code,
      lineTags,
      mutations: [
        { tag: "coin-permutations-counted", whyWrong: "This count has the sum loop outside the coin loop, so 1+2 and 2+1 are counted separately (orderings, not combinations).", code: mut("perm") },
        { tag: "coin-ways-base-zero", whyWrong: "This output starts ways[0] at 0. There is exactly one way to make 0 (use no coins); without it nothing is ever counted.", code: mut("base0") },
        { tag: "coin-used-once", whyWrong: "This count scans sums downwards, so each coin is used at most once (0/1 style). The supply is unlimited, so the sum loop runs upwards.", code: mut("once") },
        { tag: "coin-min-greedy", whyWrong: "This minimum comes from taking the largest coin first. Greedy is not optimal for every coin system; the DP checks every last coin.", code: mut("greedy") },
      ],
      explain: (answer) => `ways[s] += ways[s − c] with coins outside counts each multiset once; best[s] = min(best[s − c] + 1). Output: ${answer}`,
    };
  },
};
