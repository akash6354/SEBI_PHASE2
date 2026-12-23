/**
 * Complexity questions on identifying growth by doubling the input: the program counts the basic steps of three
 * loop nests at n and at 2n and prints 100 × steps(2n) / steps(n) for each — about 200 for a linear loop, 400 for a
 * double loop, 800 for a triple loop (exact values from the counts). Wrong options are executed mutations: the
 * constant factor of the linear loop made to look like growth (counts compared as differences), the double loop
 * read as linear, and the triple loop read as quadratic.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "difference" | "quadAsLinear" | "cubeAsQuad";
type P = { n: number; c: number; d: number };

function program(lang: Lang, p: P, m: Mut): string {
  const ratio = (a: string, b: string) => (m === "difference" ? `${b} - ${a}` : `100 * ${b} / ${a}`);
  if (lang === "python") {
    return [
      "def lin(n):",
      `    return ${p.d} + sum(${p.c} for _ in range(n))`,
      "def quad(n):",
      `    return n + sum(1 for i in range(n) for j in range(${m === "quadAsLinear" ? "1" : "n"}))`,
      "def cube(n):",
      `    return n * n + sum(1 for i in range(n) for j in range(n) for k in range(${m === "cubeAsQuad" ? "1" : "n"}))`,
      `n = ${p.n}`,
      `print(${["lin", "quad", "cube"].map((f) => ratio(`${f}(n)`, `${f}(2 * n)`).replace(/\//g, "//")).join(", ")})`,
    ].join("\n");
  }
  const java = lang === "java";
  const st = java ? "    static " : "";
  const helper = [
    `${st}long lin(long n) { long s = ${p.d}; for (long i = 0; i < n; i++) s += ${p.c}; return s; }`,
    `${st}long quad(long n) { long s = 0; for (long i = 0; i < n; i++) { s++; for (long j = 0; j < ${m === "quadAsLinear" ? "1" : "n"}; j++) s++; } return s; }`,
    `${st}long cube(long n) { long s = 0; for (long i = 0; i < n; i++) for (long j = 0; j < n; j++) { s++; for (long k = 0; k < ${m === "cubeAsQuad" ? "1" : "n"}; k++) s++; } return s; }`,
  ].join("\n");
  const outs = ["lin", "quad", "cube"].map((f) => `(${ratio(`${f}(n)`, `${f}(2 * n)`)})`);
  const lines = [`long n = ${p.n};`, java ? `System.out.println(${outs.join(' + " " + ')});` : `std::cout << ${outs.join(' << " " << ')} << std::endl;`];
  return java ? javaProg(lines, helper) : cppProg(lines, helper);
}

export const template: Template = {
  id: "tpl-doubling-ratio",
  version: "1",
  nodeIds: ["lang.complexity.asymptotic"],
  type: "complexity",
  subconcepts: ["growth-order-ranking", "dominant-term", "big-o-definition"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 6977);
    const difficulty = difficultyOf(seed);
    const p: P = { n: r.int(5, { easy: 12, medium: 20, hard: 30, exam_plus: 40 }[difficulty]), c: r.int(3, 50), d: r.int(10, 200) };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["def lin", "big-o-definition"], ["long lin", "big-o-definition"], ["def quad", "dominant-term"], ["long quad", "dominant-term"], ["def cube", "growth-order-ranking"], ["long cube", "growth-order-ranking"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `lin(n) does ${p.d} setup steps plus ${p.c} per element; quad(n) does one step per row plus a double loop n × n; cube(n) one step per (i, j) plus a triple loop n × n × n. For n = ${p.n}, the program prints 100 × steps(2n) / steps(n) for each (integer division). What is printed?`,
      difficulty,
      watchedVars: ["n", "s"],
      code,
      lineTags,
      mutations: [
        { tag: "constant-factor-ignored", whyWrong: "This output compares the counts by their difference, which grows with the constant factor and with n. The ratio of counts after doubling n is what reveals the growth order: ×2, ×4, ×8.", code: mut("difference") },
        { tag: "growth-order-wrong", whyWrong: "This output treats the double loop as linear. Doubling n doubles both loop ranges, so its count grows four-fold.", code: mut("quadAsLinear") },
        { tag: "dominant-term-kept-all", whyWrong: "This output treats the triple loop as quadratic. Three nested ranges of n each multiply: doubling n multiplies the count by 8.", code: mut("cubeAsQuad") },
      ],
      explain: (answer) => `The ratios approach 200, 400 and 800 (×2, ×4, ×8) as n grows; the lower-order terms (setup, per-row steps) pull them slightly below. Output: ${answer}`,
    };
  },
};
