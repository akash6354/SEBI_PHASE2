/**
 * Output questions on a tail-recursive function with an accumulator and the loop it turns into:
 * f(n, acc) = acc if n == 0 else f(n - 1, acc + n * k), started as f(N, base). The loop keeps acc and counts
 * down. The program prints the recursive result, the loop result and the number of calls made.
 * Wrong options are executed mutations: the base case returning 0 instead of the accumulator, the loop stopping
 * one step early (n > 1), and the call count not including the final (base-case) call.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "baseZero" | "loopShort" | "callsMinusOne";
type P = { N: number; k: number; base: number };

function program(lang: Lang, p: P, m: Mut): string {
  const ret = m === "baseZero" ? "0" : "acc";
  const loopCond = m === "loopShort" ? "n > 1" : "n > 0";
  if (lang === "python") {
    return [
      "calls = 0",
      "def f(n, acc):",
      "    global calls",
      "    calls += 1",
      "    if n == 0:",
      `        return ${ret}`,
      `    return f(n - 1, acc + n * ${p.k})`,
      `rec = f(${p.N}, ${p.base})`,
      `n, acc = ${p.N}, ${p.base}`,
      `while ${loopCond}:`,
      `    acc += n * ${p.k}`,
      "    n -= 1",
      `print(rec, acc, calls${m === "callsMinusOne" ? " - 1" : ""})`,
    ].join("\n");
  }
  const java = lang === "java";
  const helper = [
    `${java ? "    static " : ""}int calls = 0;`,
    `${java ? "    static " : ""}int f(int n, int acc) {`,
    `${java ? "    " : ""}    calls++;`,
    `${java ? "    " : ""}    if (n == 0) return ${ret};`,
    `${java ? "    " : ""}    return f(n - 1, acc + n * ${p.k});`,
    `${java ? "    " : ""}}`,
  ].join("\n");
  const lines = [
    `int rec = f(${p.N}, ${p.base});`,
    `int n = ${p.N}, acc = ${p.base};`,
    `while (${loopCond}) { acc += n * ${p.k}; n--; }`,
    java ? `System.out.println(rec + " " + acc + " " + (calls${m === "callsMinusOne" ? " - 1" : ""}));` : `std::cout << rec << " " << acc << " " << calls${m === "callsMinusOne" ? " - 1" : ""} << std::endl;`,
  ];
  return java ? javaProg(lines, helper) : cppProg(lines, helper);
}

export const template: Template = {
  id: "tpl-accumulator-loop",
  version: "1",
  nodeIds: ["lang.recursion.tail-vs-iter"],
  type: "output",
  subconcepts: ["tail-recursion", "accumulator-parameter", "recursion-to-loop"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 1667);
    const difficulty = difficultyOf(seed);
    const p: P = { N: { easy: 3, medium: 4, hard: 5, exam_plus: 6 }[difficulty], k: r.int(2, 9), base: r.int(1, 20) };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["return acc", "accumulator-parameter"], ["return f(n - 1", "tail-recursion"], ["while", "recursion-to-loop"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `f(n, acc) returns acc when n == 0 and otherwise returns f(n - 1, acc + n * ${p.k}) (a tail call), counting each call. The program prints f(${p.N}, ${p.base}), the same computation as a while loop, and the number of calls. What is printed?`,
      difficulty,
      watchedVars: ["n", "acc", "calls"],
      code,
      lineTags,
      mutations: [
        { tag: "accumulator-ignored", whyWrong: "This output returns 0 at the base case. The whole answer has been built up in acc, so the base case returns acc.", code: mut("baseZero") },
        { tag: "tail-loop-differs", whyWrong: "This loop stops at n > 1 and never adds the n = 1 term. The loop must run while n > 0, exactly like the recursion's steps.", code: mut("loopShort") },
        { tag: "recursion-base-case", whyWrong: `This count leaves out the final call f(0, ...). Calls go from n = ${p.N} down to 0: ${p.N + 1} calls.`, code: mut("callsMinusOne") },
      ],
      explain: (answer) => `acc collects ${p.base} + ${p.k}·(${p.N} + ... + 1) = ${p.base + (p.k * p.N * (p.N + 1)) / 2}; the loop does the same additions; there are ${p.N + 1} calls including f(0, ...). Output: ${answer}`,
    };
  },
};
