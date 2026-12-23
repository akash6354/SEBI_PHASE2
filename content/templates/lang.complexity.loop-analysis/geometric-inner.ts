/**
 * Compute questions on counting loop iterations when the outer variable grows geometrically: for (i = 1; i <= n;
 * i *= m) for (j = 0; j < i; j++) count++ — the inner loop runs 1 + m + m² + ... (a geometric sum, O(n)), not
 * n × log n. A second loop pair has an inner loop that also starts at the outer index. The program prints both
 * counts. Wrong options are executed mutations: the inner bound taken as n (product of the trip counts), the
 * outer loop read as linear (i++), and <= in the inner loop.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "product" | "linearOuter" | "innerLe";
type P = { n: number; m: number; k: number };

function program(lang: Lang, p: P, m: Mut): string {
  const inner = m === "product" ? "n" : "i";
  const le = m === "innerLe" ? "<=" : "<";
  const outerStep = m === "linearOuter" ? "i += 1" : `i *= ${p.m}`;
  if (lang === "python") {
    return [
      `n, k = ${p.n}, ${p.k}`,
      "c1 = c2 = 0",
      "i = 1",
      "while i <= n:",
      `    for j in range(${inner}${le === "<=" ? " + 1" : ""}):`,
      "        c1 += 1",
      `    ${outerStep}`,
      "for i in range(k):",
      `    for j in range(i, k${m === "innerLe" ? " + 1" : ""}):`,
      "        c2 += 1",
      'print(f"geometric={c1} triangle={c2}")',
    ].join("\n");
  }
  const java = lang === "java";
  const lines = [
    `long n = ${p.n}, k = ${p.k}, c1 = 0, c2 = 0;`,
    `for (long i = 1; i <= n; ${outerStep}) for (long j = 0; j ${le} ${inner}; j++) c1++;`,
    `for (long i = 0; i < k; i++) for (long j = i; j ${le} k; j++) c2++;`,
    java ? 'System.out.println("geometric=" + c1 + " triangle=" + c2);' : 'std::cout << "geometric=" << c1 << " triangle=" << c2 << std::endl;',
  ];
  return java ? javaProg(lines) : cppProg(lines);
}

export const template: Template = {
  id: "tpl-geometric-inner",
  version: "1",
  nodeIds: ["lang.complexity.loop-analysis"],
  type: "compute",
  subconcepts: ["dependent-inner-loop", "nested-loop-product", "log-loop-halving"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 4129);
    const difficulty = difficultyOf(seed);
    const m = r.pick([2, 3]);
    const n = r.int(10, { easy: 40, medium: 100, hard: 300, exam_plus: 1000 }[difficulty]);
    const p: P = { n, m, k: r.int(4, 12) };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [[`i *= ${m}`, "log-loop-halving"], ["range(i)", "dependent-inner-loop"], ["j < i", "dependent-inner-loop"], ["range(i, k)", "nested-loop-product"], ["j = i", "nested-loop-product"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, mm)]));
    return {
      params: p,
      stem: `n = ${n}, k = ${p.k}. Loop 1: i starts at 1 and is multiplied by ${m} while i <= n; for each i an inner loop runs j = 0..i−1 (count c1). Loop 2: i = 0..k−1 and j = i..k−1 (count c2). What does the program print?`,
      difficulty,
      watchedVars: ["i", "j", "c1", "c2"],
      code,
      lineTags,
      mutations: [
        { tag: "dependent-loop-as-product", whyWrong: "This output runs the inner loop n times for every i (a product of trip counts). The inner bound is i, which grows geometrically, so the total is 1 + m + m² + … — linear in n.", code: mut("product") },
        { tag: "log-loop-as-linear", whyWrong: `This output steps i by 1. Multiplying i by ${m} each time gives only about log${m} n outer iterations.`, code: mut("linearOuter") },
        { tag: "loop-bound-off-by-one", whyWrong: "This output lets the inner loops run one extra time (<=). j < i runs exactly i times, and j from i to k − 1 runs k − i times.", code: mut("innerLe") },
      ],
      explain: (answer) => `Loop 1 sums the powers of ${m} up to ${n}; loop 2 sums k + (k − 1) + … + 1 = k(k + 1)/2. Output: ${answer}`,
    };
  },
};
