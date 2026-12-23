/**
 * Output questions on turning a tail-recursive function into a loop: gcd(a, b) = a if b == 0 else gcd(b, a % b).
 * The loop keeps (a, b) and replaces it by (b, a % b) until b is 0. The program prints the recursive result with
 * its number of calls and the loop result with its number of iterations. Wrong options are executed mutations:
 * the loop updating a before computing a % b (a lost), the loop testing a instead of b, and the call count not
 * including the final call with b == 0.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "lostA" | "testA" | "callsMinusOne";
type P = { a: number; b: number };

function program(lang: Lang, p: P, m: Mut): string {
  const cond = m === "testA" ? "a % b != 0" : "b != 0";
  if (lang === "python") {
    const body = m === "lostA" ? ["    a = b", "    b = a % b"] : ["    a, b = b, a % b"];
    return [
      "calls = 0",
      "def g(a, b):",
      "    global calls",
      "    calls += 1",
      "    return a if b == 0 else g(b, a % b)",
      `r = g(${p.a}, ${p.b})`,
      `a, b, it = ${p.a}, ${p.b}, 0`,
      `while ${cond}:`,
      ...body,
      "    it += 1",
      `print(r, calls${m === "callsMinusOne" ? " - 1" : ""}, ${m === "testA" ? "b" : "a"}, it)`,
    ].join("\n");
  }
  const java = lang === "java";
  const body = m === "lostA" ? "a = b; b = a % b;" : "int t = a % b; a = b; b = t;";
  const helper = [`${java ? "    static " : ""}int calls = 0;`, `${java ? "    static " : ""}int g(int a, int b) { calls++; return b == 0 ? a : g(b, a % b); }`].join("\n");
  const lines = [
    `int r = g(${p.a}, ${p.b});`,
    `int a = ${p.a}, b = ${p.b}, it = 0;`,
    `while (${cond}) { ${body} it++; }`,
    java ? `System.out.println(r + " " + (calls${m === "callsMinusOne" ? " - 1" : ""}) + " " + ${m === "testA" ? "b" : "a"} + " " + it);` : `std::cout << r << " " << calls${m === "callsMinusOne" ? " - 1" : ""} << " " << ${m === "testA" ? "b" : "a"} << " " << it << std::endl;`,
  ];
  return java ? javaProg(lines, helper) : cppProg(lines, helper);
}

export const template: Template = {
  id: "tpl-gcd-steps",
  version: "1",
  nodeIds: ["lang.recursion.tail-vs-iter"],
  type: "output",
  subconcepts: ["tail-recursion", "recursion-to-loop"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 7823);
    const difficulty = difficultyOf(seed);
    const g = r.int(2, 9);
    const a = g * r.int(3, { easy: 9, medium: 20, hard: 40, exam_plus: 90 }[difficulty]), b = g * r.int(2, 8);
    if (a === b || a % b === 0) return null;
    const p: P = { a, b };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["g(b, a % b)", "tail-recursion"], ["while", "recursion-to-loop"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `gcd(a, b) returns a when b == 0, otherwise gcd(b, a % b) — a tail call — and every call is counted. The same computation as a loop replaces (a, b) by (b, a % b) while b != 0, counting iterations. For a = ${a}, b = ${b} the program prints the recursive result, the calls, the loop result and the iterations. What is printed?`,
      difficulty,
      watchedVars: ["a", "b", "calls", "it"],
      code,
      lineTags,
      mutations: [
        { tag: "tail-loop-differs", whyWrong: "This loop assigns a = b before computing a % b, so the remainder uses the new a. The pair must be updated simultaneously (or through a temporary).", code: mut("lostA") },
        { tag: "accumulator-ignored", whyWrong: "This loop stops when a % b == 0 and reports b, one step before the recursion's base case. It gives the same gcd but one iteration fewer; the loop mirrors the recursion only when it tests b != 0.", code: mut("testA") },
        { tag: "recursion-base-case", whyWrong: "This count leaves out the last call, gcd(x, 0). The base-case call is a call too.", code: mut("callsMinusOne") },
      ],
      explain: (answer) => `Each recursive call becomes one loop iteration; the recursion makes one more call than the loop has iterations (the base case). Output: ${answer}`,
    };
  },
};
