/**
 * Output questions on truncating vs flooring division with a negative dividend, side by side in one language.
 *   Java: a / b and a % b truncate toward zero; Math.floorDiv / Math.floorMod floor.
 *   C++: / and % truncate; a floor quotient is computed explicitly ((a - r) / b with the floored remainder).
 *   Python: // and % floor; int(a / b) truncates (via float); math.fmod truncates the remainder.
 * The program prints the truncated quotient and remainder, then the floored pair. Wrong options are executed
 * mutations: the two pairs swapped (each language's default read as the other rule), the remainder's sign taken
 * from the divisor in both, and the floored quotient computed as truncated − 1 even when exact.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "swapped" | "modSignDivisor" | "alwaysMinus" | "floatDiv";
type P = { a: number; b: number };

function program(lang: Lang, p: P, m: Mut): string {
  if (lang === "python") {
    const tq = m === "floatDiv" ? "a / b" : "int(a / b)", tr = "int(math.fmod(a, b))", fq = m === "alwaysMinus" ? "int(a / b) - 1" : "a // b", fr = m === "alwaysMinus" ? "a - b * (int(a / b) - 1)" : "a % b";
    const out = m === "swapped" ? [fq, fr, tq, tr] : m === "modSignDivisor" ? [tq, fr, fq, fr] : [tq, tr, fq, fr];
    return ["import math", `a, b = ${p.a}, ${p.b}`, `print(${out.join(", ")})`].join("\n");
  }
  const java = lang === "java";
  const tq = m === "floatDiv" ? "(double) a / b" : "a / b", tr = "a % b";
  const fq = m === "alwaysMinus" ? "a / b - 1" : java ? "Math.floorDiv(a, b)" : "floorDivI(a, b)";
  const fr = m === "alwaysMinus" ? "a - b * (a / b - 1)" : java ? "Math.floorMod(a, b)" : "floorModI(a, b)";
  const out = m === "swapped" ? [fq, fr, tq, tr] : m === "modSignDivisor" ? [tq, fr, fq, fr] : [tq, tr, fq, fr];
  const helper = "int floorModI(int a, int b) { int r = a % b; return (r != 0 && ((r < 0) != (b < 0))) ? r + b : r; }\nint floorDivI(int a, int b) { return (a - floorModI(a, b)) / b; }";
  const lines = [`int a = ${p.a}, b = ${p.b};`, java ? `System.out.println(${out.map((e) => `(${e})`).join(' + " " + ')});` : `std::cout << ${out.map((e) => `(${e})`).join(' << " " << ')} << std::endl;`];
  return java ? javaProg(lines) : cppProg(lines, helper);
}

export const template: Template = {
  id: "tpl-floor-vs-trunc",
  version: "1",
  nodeIds: ["lang.ops.int-div-mod"],
  type: "output",
  subconcepts: ["int-division-truncation", "python-floor-division", "mod-sign-c-java", "mod-sign-python"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 3557);
    const difficulty = difficultyOf(seed);
    const b = r.int(2, 9) * (difficulty === "exam_plus" ? r.pick([1, -1]) : 1);
    const a = -r.int(3, 60);
    if (a % b === 0) return null; // the two rules agree on exact divisions
    const p: P = { a, b };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["a / b", "int-division-truncation"], ["a // b", "python-floor-division"], ["a % b", "mod-sign-c-java"], ["floorMod", "mod-sign-python"], ["floorModI(a, b)", "mod-sign-python"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `a = ${a}, b = ${b}. The program prints the quotient and remainder with truncation toward zero (C++/Java / and %, Python int(a / b) and math.fmod), then with flooring (Java Math.floorDiv/floorMod, a C++ helper, Python // and %). What is printed?`,
      difficulty,
      watchedVars: ["a", "b"],
      code,
      lineTags,
      mutations: [
        { tag: "div-truncation-direction", whyWrong: "This output swaps the two rules. Truncation moves the quotient toward zero; flooring moves it down (more negative for a negative result).", code: mut("swapped") },
        { tag: "modulo-negative", whyWrong: "This output gives the truncated remainder the divisor's sign. With truncation the remainder takes the sign of the DIVIDEND; only the floored remainder takes the divisor's sign.", code: mut("modSignDivisor") },
        { tag: "int-vs-float-division", whyWrong: "This output keeps the fraction in the first quotient. Integer division of two ints (C++/Java /, Python int(a / b)) drops the fractional part.", code: mut("floatDiv") },
        { tag: "floor-always-minus-one", whyWrong: "This output computes the floored quotient as the truncated one minus 1. That is right only when the exact quotient is negative and not whole; for a positive quotient both rules agree.", code: mut("alwaysMinus") },
      ],
      explain: (answer) => `Truncated: q = ${Math.trunc(a / b)}, r = ${a - b * Math.trunc(a / b)} (sign of a). Floored: q = ${Math.floor(a / b)}, r = ${a - b * Math.floor(a / b)} (sign of b). Output: ${answer}`,
    };
  },
};
