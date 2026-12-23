/**
 * Output questions (C++) on overload resolution between f(int) and f(double) with arguments of other arithmetic
 * types. An exact match wins; next an integral PROMOTION (char, signed char, short, bool → int) or the float →
 * double promotion; both are better than any conversion. So char/short/bool pick f(int) and float picks
 * f(double). The answer comes from execution; wrong options print what each misreading predicts: a char treated
 * as non-numeric (going to double), float converted to int, and bool treated as non-numeric.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { MEDIUM_SEEDS, cppProg, difficultyOf, literal } from "@/lib/templates/kit";

const ARGS = ["char", "short", "bool", "float", "int", "double"] as const;
type Arg = (typeof ARGS)[number];
const DECL: Record<Arg, string> = { char: "char", short: "short", bool: "bool", float: "float", int: "int", double: "double" };
const INIT: Record<Arg, (r: ReturnType<typeof prng>) => string> = {
  char: (r) => `'${r.pick(["a", "z", "7", "Q"])}'`,
  short: (r) => `${r.int(1, 300)}`,
  bool: (r) => (r.chance(0.5) ? "true" : "false"),
  float: (r) => `${r.int(1, 9)}.5f`,
  int: (r) => `${r.int(1, 99)}`,
  double: (r) => `${r.int(1, 9)}.25`,
};
const TRUTH: Record<Arg, string> = { char: "int", short: "int", bool: "int", float: "double", int: "int", double: "double" };

type P = { args: Arg[]; inits: string[] };

function program(p: P): string {
  return cppProg([
    ...p.args.map((a, i) => `${DECL[a]} v${i} = ${p.inits[i]};`),
    `std::cout << ${p.args.map((_, i) => `f(v${i})`).join(' << " " << ')} << std::endl;`,
  ], ['std::string f(int) { return "int"; }', 'std::string f(double) { return "double"; }'].join("\n"), "#include <iostream>\n#include <string>");
}

export const template: Template = {
  id: "tpl-cpp-promotion",
  version: "1",
  nodeIds: ["oop.poly.overloading"],
  type: "output",
  subconcepts: ["overload-exact-vs-promotion", "overload-signature"],
  languages: ["cpp"],
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 8461);
    const difficulty = difficultyOf(seed);
    const n = { easy: 3, medium: 4, hard: 5, exam_plus: 6 }[difficulty];
    const args = r.shuffle<Arg>(["char", "float", "bool", ...r.shuffle<Arg>(["short", "int", "double"]).slice(0, n - 3)]);
    const p: P = { args, inits: args.map((a) => INIT[a](r)) };
    const code = { cpp: program(p) };
    const lineTags = { cpp: tagLines(code.cpp, [["f(int)", "overload-signature"], ["f(double)", "overload-exact-vs-promotion"]]) };
    const line = (over: Partial<Record<Arg, string>>) => args.map((a) => over[a] ?? TRUTH[a]).join(" ");
    const lit = (t: string) => ({ cpp: literal("cpp", t) });
    return {
      params: p,
      stem: `C++: std::string f(int) returns "int" and f(double) returns "double". It is called with variables of type ${args.join(", ")}. What is printed (space-separated)?`,
      difficulty,
      watchedVars: args.map((_, i) => `v${i}`),
      code,
      lineTags,
      mutations: [
        { tag: "char-is-string", whyWrong: "This output sends the char to f(double), as if a char were not a number. char → int is an integral promotion, which beats the char → double conversion.", code: lit(line({ char: "double" })) },
        { tag: "promotion-ignored", whyWrong: "This output sends the float to f(int). float → double is a floating-point promotion, better than the float → int conversion.", code: lit(line({ float: "int" })) },
        { tag: "bool-not-integral", whyWrong: "This output sends the bool to f(double). bool → int is an integral promotion, so f(int) is chosen.", code: lit(line({ bool: "double" })) },
      ],
      explain: (answer) => `Exact matches first; then promotions (char, short and bool → int; float → double) beat every conversion. Output: ${answer}`,
    };
  },
};
