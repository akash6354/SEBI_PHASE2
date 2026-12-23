/**
 * Complexity questions on recursion stack space, measured by running: lin(n) recurses on n − 1 (depth grows with
 * n), half(lo, hi) splits the range in two halves (depth grows with log n, although it makes ~2n calls). Each
 * function records the deepest call level reached (the root call is depth 1). The program prints both maximum
 * depths and the number of calls half made. Wrong options are executed mutations: the depth reported as the
 * number of calls, the root not counted (depth starting at 0), and only one half explored.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "depthIsCalls" | "rootZero" | "oneHalf";
type P = { n: number };

function program(lang: Lang, p: P, m: Mut): string {
  const start = m === "rootZero" ? "0" : "1";
  if (lang === "python") {
    return [
      "deep_lin = deep_half = calls = 0",
      "def lin(n, d):",
      "    global deep_lin",
      "    deep_lin = max(deep_lin, d)",
      "    if n > 0:",
      "        lin(n - 1, d + 1)",
      "def half(lo, hi, d):",
      "    global deep_half, calls",
      "    calls += 1",
      `    deep_half = ${m === "depthIsCalls" ? "calls" : "max(deep_half, d)"}`,
      "    if hi - lo > 1:",
      "        mid = (lo + hi) // 2",
      "        half(lo, mid, d + 1)",
      ...(m === "oneHalf" ? [] : ["        half(mid, hi, d + 1)"]),
      `lin(${p.n}, ${start})`,
      `half(0, ${p.n}, ${start})`,
      'print(f"linear={deep_lin} halving={deep_half} calls={calls}")',
    ].join("\n");
  }
  const java = lang === "java";
  const st = java ? "    static " : "";
  const mx = java ? "Math.max" : "std::max";
  const helper = [
    `${st}int deepLin = 0, deepHalf = 0, calls = 0;`,
    `${st}void lin(int n, int d) { deepLin = ${mx}(deepLin, d); if (n > 0) lin(n - 1, d + 1); }`,
    `${st}void half(int lo, int hi, int d) { calls++; deepHalf = ${m === "depthIsCalls" ? "calls" : `${mx}(deepHalf, d)`}; if (hi - lo > 1) { int mid = (lo + hi) / 2; half(lo, mid, d + 1);${m === "oneHalf" ? "" : " half(mid, hi, d + 1);"} } }`,
  ].join("\n");
  const lines = [`lin(${p.n}, ${start});`, `half(0, ${p.n}, ${start});`, java ? 'System.out.println("linear=" + deepLin + " halving=" + deepHalf + " calls=" + calls);' : 'std::cout << "linear=" << deepLin << " halving=" << deepHalf << " calls=" << calls << std::endl;'];
  return java ? javaProg(lines, helper) : cppProg(lines, helper, "#include <algorithm>\n#include <iostream>");
}

export const template: Template = {
  id: "tpl-stack-depth",
  version: "1",
  nodeIds: ["lang.complexity.space"],
  type: "complexity",
  subconcepts: ["recursion-stack-space", "auxiliary-space"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 2381);
    const difficulty = difficultyOf(seed);
    const n = r.int({ easy: 4, medium: 8, hard: 16, exam_plus: 30 }[difficulty], { easy: 8, medium: 16, hard: 32, exam_plus: 64 }[difficulty]);
    const p: P = { n };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["lin(n - 1, d + 1)", "recursion-stack-space"], ["half(lo, mid, d + 1)", "recursion-stack-space"], ["calls", "auxiliary-space"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `lin(n, d) recurses on n − 1 until n = 0; half(lo, hi, d) splits [lo, hi) into two halves until a range has one element. Each records the deepest level d reached, starting from d = 1 at the first call; half also counts its calls. For n = ${n} (half on [0, ${n})), what is printed?`,
      difficulty,
      watchedVars: ["d", "calls"],
      code,
      lineTags,
      mutations: [
        { tag: "stack-depth-vs-calls", whyWrong: "This output reports the number of calls as the stack depth. Calls that have returned free their stack frames; space depends on the deepest chain of calls active at once.", code: mut("depthIsCalls") },
        { tag: "recursion-base-case", whyWrong: "This output starts counting at 0, leaving out the first call's own frame. The first call is depth 1.", code: mut("rootZero") },
        { tag: "stack-space-ignored", whyWrong: "This output explores only one half of each range, so it undercounts the calls. Both halves are explored; the depth stays logarithmic because they run one after the other.", code: mut("oneHalf") },
      ],
      explain: (answer) => `lin keeps ${n} + 1 frames stacked at its deepest (linear space). half only ever has one chain of halvings active, so its depth is about log2 ${n} + 1, even though it makes about 2·${n} − 1 calls. Output: ${answer}`,
    };
  },
};
