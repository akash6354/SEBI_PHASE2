/**
 * Output questions on default arguments and early returns. C++: int f(int a, int b = B, int c = C) — trailing
 * parameters only, filled left to right, so f(x, y) sets b and keeps c's default. Python: def f(a, b=B, c=C) with a
 * keyword call f(x, c=z) skips b. Java has no default arguments: overloads delegate (f(a) → f(a, B), f(a, b) →
 * f(a, b, C)). f returns early with a − b when a < b. Wrong options print what each misreading predicts.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg, literal } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type P = { B: number; C: number; x1: number; x2: number; y2: number; x3: number; z3: number };

const f = (a: number, b: number, c: number) => (a < b ? a - b : a * 10 + b + c);

function program(lang: Lang, p: P): string {
  if (lang === "python") {
    return [`def f(a, b=${p.B}, c=${p.C}):`, "    if a < b:", "        return a - b", "    return a * 10 + b + c", `print(f(${p.x1}), f(${p.x2}, ${p.y2}), f(${p.x3}, c=${p.z3}))`].join("\n");
  }
  if (lang === "java") {
    const extra = [
      `    static int f(int a) { return f(a, ${p.B}); }`,
      `    static int f(int a, int b) { return f(a, b, ${p.C}); }`,
      "    static int f(int a, int b, int c) { if (a < b) return a - b; return a * 10 + b + c; }",
    ].join("\n");
    return javaProg([`System.out.println(f(${p.x1}) + " " + f(${p.x2}, ${p.y2}) + " " + f(${p.x3}, ${p.B}, ${p.z3}));`], extra);
  }
  return cppProg([`std::cout << f(${p.x1}) << " " << f(${p.x2}, ${p.y2}) << " " << f(${p.x3}, ${p.B}, ${p.z3}) << std::endl;`], `int f(int a, int b = ${p.B}, int c = ${p.C}) {\n    if (a < b) return a - b;\n    return a * 10 + b + c;\n}`);
}

export const template: Template = {
  id: "tpl-default-args",
  version: "1",
  nodeIds: ["lang.func.defaults-returns"],
  type: "output",
  subconcepts: ["default-args-cpp", "return-early"],
  languages: LANGS3,
  seeds: 90, // about half the seeds separate all three mutants
  generate(seed) {
    const r = prng(seed + 8209);
    const difficulty = difficultyOf(seed);
    const p: P = { B: r.int(2, 6), C: r.int(1, 9), x1: r.int(3, 9), x2: r.int(1, 9), y2: r.int(2, 9), x3: r.int(3, 9), z3: r.int(10, 30) };
    if (difficulty !== "easy" && p.x2 >= p.y2) p.x2 = p.y2 - 1; // one call takes the early return
    if (p.x1 < p.B || p.x3 < p.B) return null;
    const { B, C, x1, x2, y2, x3, z3 } = p;
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p);
      lineTags[l] = tagLines(code[l]!, [[`int b = ${B}`, "default-args-cpp"], [`b=${B}`, "default-args-cpp"], ["return a - b", "return-early"]]);
    }
    const lit = (t: string) => Object.fromEntries(LANGS3.map((l) => [l, literal(l, t)]));
    const call2 = f(x2, y2, C);
    return {
      params: p,
      stem: `f(a, b = ${B}, c = ${C}) returns a − b when a < b, otherwise a·10 + b + c (Java writes the defaults as delegating overloads). The program prints f(${x1}), f(${x2}, ${y2}) and f(${x3}) with c = ${z3} and b left at its default. What is printed?`,
      difficulty,
      watchedVars: ["a", "b", "c"],
      code,
      lineTags,
      mutations: [
        { tag: "default-arg-skipped", whyWrong: `This output lets the second argument of f(${x2}, ${y2}) fill c. Positional arguments fill parameters left to right, so ${y2} goes to b and c keeps ${C}.`, code: lit(`${f(x1, B, C)} ${f(x2, B, y2)} ${f(x3, B, z3)}`) },
        { tag: "early-return-ignored", whyWrong: `This output runs the full formula for f(${x2}, ${y2}) although a < b. The return a − b leaves the function there.`, code: lit(`${f(x1, B, C)} ${x2 * 10 + y2 + C} ${f(x3, B, z3)}`) },
        { tag: "default-arg-order", whyWrong: `This output gives b and c each other's defaults. b defaults to ${B} and c to ${C}.`, code: lit(`${f(x1, C, B)} ${call2} ${f(x3, C, z3)}`) },
      ],
      explain: (answer) => `f(${x1}) uses both defaults; f(${x2}, ${y2}) sets b, keeps c = ${C}${x2 < y2 ? " and returns early" : ""}; the last call keeps b = ${B} and sets c = ${z3}. Output: ${answer}`,
    };
  },
};
