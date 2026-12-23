/**
 * Compute questions on a divide-and-conquer recurrence evaluated by running it: T(1) = c, T(n) = a·T(n / b) + n
 * for n = b^k. The program evaluates T recursively and counts the base-case calls (the leaves, a^k).
 * Wrong options are executed mutations: only one subproblem followed (a = 1), the combine cost dropped (+ 1
 * instead of + n), and the base case costed 0.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "oneBranch" | "noCombine" | "freeBase";
type P = { a: number; b: number; n: number; c: number };

function program(lang: Lang, p: P, m: Mut): string {
  const calls = m === "oneBranch" ? "1" : `${p.a}`;
  const comb = m === "noCombine" ? "1" : "n";
  const base = m === "freeBase" ? "0" : `${p.c}`;
  if (lang === "python") {
    return [
      "leaves = 0",
      "def T(n):",
      "    global leaves",
      "    if n == 1:",
      "        leaves += 1",
      `        return ${base}`,
      `    return sum(T(n // ${p.b}) for _ in range(${calls})) + ${comb}`,
      `print("T=" + str(T(${p.n})), "leaves=" + str(leaves))`,
    ].join("\n");
  }
  const java = lang === "java";
  const helper = [
    `${java ? "    static " : ""}long leaves = 0;`,
    `${java ? "    static " : ""}long T(long n) {`,
    `${java ? "    " : ""}    if (n == 1) { leaves++; return ${base}; }`,
    `${java ? "    " : ""}    long s = 0;`,
    `${java ? "    " : ""}    for (int i = 0; i < ${calls}; i++) s += T(n / ${p.b});`,
    `${java ? "    " : ""}    return s + ${comb};`,
    `${java ? "    " : ""}}`,
  ].join("\n");
  const lines = [`long t = T(${p.n});`, java ? 'System.out.println("T=" + t + " leaves=" + leaves);' : 'std::cout << "T=" << t << " leaves=" << leaves << std::endl;'];
  return java ? javaProg(lines, helper) : cppProg(lines, helper);
}

export const template: Template = {
  id: "tpl-dc-recurrence-work",
  version: "1",
  nodeIds: ["algo.dc.paradigm"],
  type: "compute",
  subconcepts: ["dc-recurrence", "divide-conquer-combine"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 8111);
    const difficulty = difficultyOf(seed);
    const a = r.pick([2, 3, 4]), b = r.pick([2, 3]), k = { easy: 2, medium: 3, hard: 3, exam_plus: 4 }[difficulty], c = r.int(1, 3);
    const p: P = { a, b, n: b ** k, c };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [[`T(n // ${b})`, "dc-recurrence"], [`T(n / ${b})`, "dc-recurrence"], ["+ n", "divide-conquer-combine"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `T(1) = ${c} and T(n) = ${a}·T(n/${b}) + n. The program evaluates T(${p.n}) recursively and counts the base-case calls (the leaves of the recursion tree). What is printed?`,
      difficulty,
      watchedVars: ["n", "leaves"],
      code,
      lineTags,
      mutations: [
        { tag: "recurrence-misread", whyWrong: `This output follows only one subproblem per call, as in T(n) = T(n/${b}) + n. Here each call makes ${a} recursive calls.`, code: mut("oneBranch") },
        { tag: "dc-combine-cost-ignored", whyWrong: "This output charges 1 per call instead of n for dividing and combining. The + n term is the work at each call.", code: mut("noCombine") },
        { tag: "dc-base-case-cost", whyWrong: `This output treats the base case as free. Each of the ${a}^${k} leaves costs T(1) = ${c}.`, code: mut("freeBase") },
      ],
      explain: (answer) => `Level j of the recursion tree has ${a}^j calls on size ${p.n}/${b}^j, each adding its size; the ${a}^${k} leaves add ${c} each. Output: ${answer}`,
    };
  },
};
