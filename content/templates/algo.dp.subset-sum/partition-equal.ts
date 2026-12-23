/**
 * Output questions on partitioning into two equal-sum halves: if the total is odd it is impossible; otherwise
 * run 1-D subset sum to total / 2 (downward loop). The program prints the total, the target and the verdict, and
 * the number of distinct sums reachable up to the target. Wrong options are executed mutations: the odd check
 * dropped (integer half used anyway), the upward loop (items reused), and the verdict read from ok[target − 1].
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "noOddCheck" | "upward" | "offByOne";
type P = { xs: number[] };

function program(lang: Lang, p: P, m: Mut): string {
  const verdict = m === "offByOne" ? "ok[T - 1]" : "ok[T]";
  if (lang === "python") {
    const loop = m === "upward" ? "range(x, T + 1)" : "range(T, x - 1, -1)";
    return [
      `xs = [${p.xs.join(", ")}]`,
      "S = sum(xs)",
      "T = S // 2",
      "ok = [True] + [False] * T",
      "for x in xs:",
      `    for s in ${loop}:`,
      "        if ok[s - x]:",
      "            ok[s] = True",
      `can = ${m === "noOddCheck" ? verdict : `S % 2 == 0 and ${verdict}`}`,
      "print(S, T, can, sum(ok))",
    ].join("\n");
  }
  const java = lang === "java";
  const loop = m === "upward" ? "for (int s = x; s <= T; s++)" : "for (int s = T; s >= x; s--)";
  const lines = [
    java ? `int[] xs = {${p.xs.join(", ")}};` : `std::vector<int> xs = {${p.xs.join(", ")}};`,
    "int S = 0;",
    "for (int x : xs) S += x;",
    "int T = S / 2;",
    java ? "boolean[] ok = new boolean[T + 1];" : "std::vector<bool> ok(T + 1, false);",
    "ok[0] = true;",
    `for (int x : xs) ${loop} if (ok[s - x]) ok[s] = true;`,
    `${java ? "boolean" : "bool"} can = ${m === "noOddCheck" ? verdict : `S % 2 == 0 && ${verdict}`};`,
    "int reach = 0;",
    "for (int s = 0; s <= T; s++) if (ok[s]) reach++;",
    java ? 'System.out.println(S + " " + T + " " + (can ? "True" : "False") + " " + reach);' : 'std::cout << S << " " << T << " " << (can ? "True" : "False") << " " << reach << std::endl;',
  ];
  return java ? javaProg(lines) : cppProg(lines, "", "#include <iostream>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-partition-equal",
  version: "1",
  nodeIds: ["algo.dp.subset-sum"],
  type: "output",
  subconcepts: ["partition-equal-subset", "subset-sum-1d"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 7621);
    const difficulty = difficultyOf(seed);
    const n = { easy: 3, medium: 4, hard: 5, exam_plus: 6 }[difficulty];
    const xs = Array.from({ length: n }, () => r.int(1, 9));
    const p: P = { xs };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["S % 2 == 0", "partition-equal-subset"], ["range(T, x - 1, -1)", "subset-sum-1d"], ["s = T; s >= x", "subset-sum-1d"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Can [${xs.join(", ")}] be split into two groups with equal sums? The program computes the total S, the target T = S / 2 (integer), runs a 1-D subset-sum table up to T (each number used once), and prints S, T, the verdict (S even and T reachable), and how many sums 0..T are reachable. What is printed?`,
      difficulty,
      watchedVars: ["S", "T", "ok"],
      code,
      lineTags,
      mutations: [
        { tag: "partition-odd-total", whyWrong: "This verdict ignores an odd total. Two equal integer halves are impossible when S is odd, even if S / 2 (rounded down) is reachable.", code: mut("noOddCheck") },
        { tag: "subset-item-reused", whyWrong: "This table scans sums upwards, so a number can be used twice. Scanning downwards uses each number at most once.", code: mut("upward") },
        { tag: "subset-sum-range", whyWrong: "This verdict reads ok[T − 1]. The question is whether exactly T is reachable.", code: mut("offByOne") },
      ],
      explain: (answer) => `S = ${xs.reduce((a, b) => a + b, 0)}; a split exists only for an even S with a subset summing to S / 2. Output: ${answer}`,
    };
  },
};
