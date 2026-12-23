/**
 * Output questions on a suffix (backward) DP table: ways[i] counts the ways to reach step n from step i with jumps
 * of 1 or k, so ways[n] = 1 and ways[i] = ways[i + 1] + ways[i + k] (0 beyond n); the table must be filled from n
 * DOWN to 0. Blocked steps have 0 ways. The program prints ways[0] and the table. Wrong options are executed
 * mutations: the table filled from 0 upwards (reading cells not yet computed), the base ways[n] = 0, and blocked
 * steps ignored.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "forward" | "base0" | "ignoreBlocked";
type P = { n: number; k: number; blocked: number[] };

function program(lang: Lang, p: P, m: Mut): string {
  const blockedTest = m === "ignoreBlocked" ? "false" : "blk[i]";
  if (lang === "python") {
    const order = m === "forward" ? "range(n)" : "range(n - 1, -1, -1)";
    return [
      `n, k = ${p.n}, ${p.k}`,
      `blk = [${Array.from({ length: p.n + 1 }, (_, i) => (p.blocked.includes(i) ? "True" : "False")).join(", ")}]`,
      "ways = [0] * (n + k + 1)",
      `ways[n] = ${m === "base0" ? 0 : 1}`,
      `for i in ${order}:`,
      `    ways[i] = 0 if ${blockedTest === "false" ? "False" : blockedTest} else ways[i + 1] + ways[i + k]`,
      'print(ways[0], " ".join(map(str, ways[:n + 1])))',
    ].join("\n");
  }
  const java = lang === "java";
  const order = m === "forward" ? "for (int i = 0; i < n; i++)" : "for (int i = n - 1; i >= 0; i--)";
  const lines = [
    `int n = ${p.n}, k = ${p.k};`,
    java ? `boolean[] blk = {${Array.from({ length: p.n + 1 }, (_, i) => String(p.blocked.includes(i))).join(", ")}};` : `bool blk[] = {${Array.from({ length: p.n + 1 }, (_, i) => String(p.blocked.includes(i))).join(", ")}};`,
    java ? "long[] ways = new long[n + k + 1];" : "std::vector<long> ways(n + k + 1, 0);",
    ...(m === "ignoreBlocked" && !java ? ["(void)blk; // the blocked-steps-ignored mutant never reads it"] : []),
    `ways[n] = ${m === "base0" ? 0 : 1};`,
    `${order} ways[i] = ${blockedTest} ? 0 : ways[i + 1] + ways[i + k];`,
    java ? "StringBuilder s = new StringBuilder();" : "std::string s;",
    `for (int i = 0; i <= n; i++) ${java ? 's.append(" ").append(ways[i]);' : 's += " " + std::to_string(ways[i]);'}`,
    java ? "System.out.println(ways[0] + s.toString());" : "std::cout << ways[0] << s << std::endl;",
  ];
  return java ? javaProg(lines) : cppProg(lines, "", "#include <iostream>\n#include <string>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-suffix-ways",
  version: "1",
  nodeIds: ["algo.dp.fundamentals"],
  type: "output",
  subconcepts: ["tabulation", "dp-state-definition", "overlapping-subproblems"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 3631);
    const difficulty = difficultyOf(seed);
    const n = { easy: 5, medium: 6, hard: 8, exam_plus: 10 }[difficulty];
    const k = r.int(2, 3);
    const blocked = r.shuffle(Array.from({ length: n - 1 }, (_, i) => i + 1)).slice(0, difficulty === "easy" ? 1 : 2);
    const p: P = { n, k, blocked };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["range(n - 1, -1, -1)", "tabulation"], ["i = n - 1; i >= 0", "tabulation"], ["ways[n] = 1", "dp-state-definition"], ["ways[i + 1] + ways[i + k]", "overlapping-subproblems"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Steps 0..${n}; from step i you may jump to i + 1 or i + ${k}; steps ${blocked.join(" and ")} are blocked. ways[i] counts the ways to reach ${n} from i: ways[${n}] = 1, a blocked step has 0, otherwise ways[i] = ways[i + 1] + ways[i + ${k}] (0 past ${n}), filled from i = ${n - 1} down to 0. The program prints ways[0] and the table ways[0..${n}]. What is printed?`,
      difficulty,
      watchedVars: ["ways", "i"],
      code,
      lineTags,
      mutations: [
        { tag: "tabulation-order-wrong", whyWrong: "This table is filled from 0 upwards, so ways[i + 1] and ways[i + k] are still 0 when they are read. A suffix table must be filled from the end.", code: mut("forward") },
        { tag: "dp-base-wrong", whyWrong: `This table starts with ways[${n}] = 0, so nothing is ever counted. Standing on the last step is exactly one way to have arrived.`, code: mut("base0") },
        { tag: "dp-state-wrong", whyWrong: "This table ignores the blocked steps. A blocked step cannot be landed on, so its ways are 0 and paths through it are lost.", code: mut("ignoreBlocked") },
      ],
      explain: (answer) => `Fill from ${n - 1} down: each open step adds the counts of the steps it can jump to. Output: ${answer}`,
    };
  },
};
