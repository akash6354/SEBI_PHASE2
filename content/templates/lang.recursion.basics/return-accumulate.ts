/**
 * Output questions on values returned through the call stack: f(n) returns b when n <= 1, else n + f(n − s);
 * the program prints f(N) and the number of calls. Wrong options are executed mutations: the recursive result
 * ignored (only the top call's n kept), the base test shifted to n < 1 (one more level), and the base case
 * returning n instead of b.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "ignored" | "baseShift" | "baseN";
type P = { N: number; s: number; b: number };

function program(lang: Lang, p: P, m: Mut): string {
  const cond = m === "baseShift" ? "n < 1" : "n <= 1";
  const base = m === "baseN" ? "n" : `${p.b}`;
  if (lang === "python") {
    return [
      "calls = 0",
      "def f(n):",
      "    global calls",
      "    calls += 1",
      `    if ${cond}:`,
      `        return ${base}`,
      ...(m === "ignored" ? [`    f(n - ${p.s})`, "    return n"] : [`    return n + f(n - ${p.s})`]),
      `print(f(${p.N}), calls)`,
    ].join("\n");
  }
  const java = lang === "java";
  const helper = [
    `${java ? "    static " : ""}int calls = 0;`,
    `${java ? "    static " : ""}int f(int n) {`,
    `${java ? "    " : ""}    calls++;`,
    `${java ? "    " : ""}    if (${cond}) return ${base};`,
    ...(m === "ignored" ? [`${java ? "    " : ""}    f(n - ${p.s});`, `${java ? "    " : ""}    return n;`] : [`${java ? "    " : ""}    return n + f(n - ${p.s});`]),
    `${java ? "    " : ""}}`,
  ].join("\n");
  const lines = [`int r = f(${p.N});`, java ? 'System.out.println(r + " " + calls);' : 'std::cout << r << " " << calls << std::endl;'];
  return java ? javaProg(lines, helper) : cppProg(lines, helper);
}

export const template: Template = {
  id: "tpl-return-accumulate",
  version: "1",
  nodeIds: ["lang.recursion.basics"],
  type: "output",
  subconcepts: ["recursion-base-case", "recursion-call-stack", "recursion-unwinding-order"],
  languages: LANGS3,
  seeds: 80, // about 60% of the seeds separate all three mutants
  generate(seed) {
    const r = prng(seed + 1123);
    const difficulty = difficultyOf(seed);
    const s = difficulty === "easy" ? 1 : r.int(1, 3);
    const N = r.int(4, { easy: 6, medium: 8, hard: 10, exam_plus: 12 }[difficulty]);
    const p: P = { N, s, b: r.int(2, 9) };
    if ((N - 1) % s === 0 && s > 1 && r.chance(0.5)) return null; // vary whether the chain lands exactly on 1
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["n <= 1", "recursion-base-case"], [`n + f(n - ${s})`, "recursion-call-stack"], ["return n +", "recursion-unwinding-order"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `f(n) returns ${p.b} when n <= 1 and otherwise n + f(n − ${s}); every call is counted. What does the program print for f(${N}) and the number of calls?`,
      difficulty,
      watchedVars: ["n", "calls"],
      code,
      lineTags,
      mutations: [
        { tag: "recursion-return-ignored", whyWrong: "This output throws away the value returned by the recursive call and keeps only the top call's n. The result is built as each call returns n + (what the deeper call returned).", code: mut("ignored") },
        { tag: "recursion-base-case", whyWrong: "This output stops at n < 1, one level deeper. The base case here is n <= 1.", code: mut("baseShift") },
        { tag: "base-case-value-wrong", whyWrong: `This output returns n from the base case. The base case returns ${p.b}, whatever n is.`, code: mut("baseN") },
      ],
      explain: (answer) => `The calls go ${N}, ${N - s}, ... until n <= 1; on the way back each adds its n to the deeper result, starting from ${p.b}. Output: ${answer}`,
    };
  },
};
