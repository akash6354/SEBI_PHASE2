/**
 * Output questions on short-circuit evaluation. v(k, b) logs k and returns the truth value b; an expression of
 * three such calls joined by && / || is evaluated (&& binds tighter than ||; evaluation is left to right and
 * stops as soon as the result is known). The program prints the logged ids, then r as 1 or 0.
 * Wrong options are executed mutations: every operand evaluated first (no short-circuit), operators grouped
 * strictly left to right, operands evaluated right to left.
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Op = "&&" | "||";
type Mut = null | "noShort" | "flat" | "rightToLeft" | "swapped" | "allOr" | "allAnd";

/** a op b op c with the real precedence written out (gcc -Wall asks for parentheses when && and || mix). */
function group(a: string, b: string, c: string, ops: [Op, Op], o: (op: Op) => string): string {
  if (ops[0] === ops[1]) return `${a} ${o(ops[0])} ${b} ${o(ops[1])} ${c}`;
  if (ops[0] === "||") return `${a} ${o("||")} (${b} ${o("&&")} ${c})`;
  return `(${a} ${o("&&")} ${b}) ${o("||")} ${c}`;
}

function expr(lang: Lang, ops: [Op, Op], vals: boolean[], mut: Mut): { pre: string[]; e: string } {
  const py = lang === "python";
  const B = (b: boolean) => (py ? (b ? "True" : "False") : lang === "java" ? String(b) : b ? "1" : "0");
  const o = (op: Op) => (py ? (op === "&&" ? "and" : "or") : op);
  const call = (k: number) => `v(${k + 1}, ${B(vals[k])})`;
  if (mut === "noShort" || mut === "rightToLeft") {
    const order = mut === "rightToLeft" ? [2, 1, 0] : [0, 1, 2];
    const decl = py ? (k: number) => `x${k} = ${call(k)}` : (k: number) => `${lang === "java" ? "boolean" : "int"} x${k} = ${call(k)};`;
    return { pre: order.map(decl), e: group("x0", "x1", "x2", ops, o) };
  }
  if (mut === "swapped" || mut === "allOr" || mut === "allAnd") {
    const T = py ? "True" : lang === "java" ? "true" : "1", F = py ? "False" : lang === "java" ? "false" : "0";
    // a ternary built only from the learner's rule: "stop when the left side is X"
    const andLike = (L: string, R: string) => (mut === "swapped" ? (py ? `(${T} if ${L} else ${R})` : `(${L} ? ${T} : ${R})`) : (py ? `(${R} if ${L} else ${F})` : `(${L} ? ${R} : ${F})`));
    const orLike = (L: string, R: string) => (mut === "swapped" ? (py ? `(${R} if ${L} else ${F})` : `(${L} ? ${R} : ${F})`) : (py ? `(${T} if ${L} else ${R})` : `(${L} ? ${T} : ${R})`));
    const f = (op: Op) => (mut === "allOr" ? orLike : mut === "allAnd" ? andLike : op === "&&" ? andLike : orLike);
    const [a, b, c] = [call(0), call(1), call(2)];
    if (mut !== "swapped" || ops[0] === ops[1]) return { pre: [], e: f(ops[1])(f(ops[0])(a, b), c) };
    return { pre: [], e: ops[0] === "||" ? f("||")(a, f("&&")(b, c)) : f("||")(f("&&")(a, b), c) };
  }
  if (mut === "flat") return { pre: [], e: `(${call(0)} ${o(ops[0])} ${call(1)}) ${o(ops[1])} ${call(2)}` };
  return { pre: [], e: group(call(0), call(1), call(2), ops, o) };
}

function program(lang: Lang, ops: [Op, Op], vals: boolean[], mut: Mut): string {
  const { pre, e } = expr(lang, ops, vals, mut);
  if (lang === "python") {
    return ["log = []", "def v(k, b):", "    log.append(str(k))", "    return b", ...pre, `r = ${e}`, 'print(" ".join(log), "r=" + ("1" if r else "0"))'].join("\n");
  }
  const ind = lang === "java" ? "        " : "    ";
  const fn = lang === "c" ? 'int v(int k, int b) { printf("%d ", k); return b; }'
    : lang === "cpp" ? 'int v(int k, int b) { std::cout << k << " "; return b; }'
      : '    static boolean v(int k, boolean b) { System.out.print(k + " "); return b; }';
  const rLine = lang === "java" ? `boolean r = ${e};` : `int r = ${e};`;
  const pr = lang === "c" ? 'printf("r=%d\\n", r ? 1 : 0);' : lang === "cpp" ? 'std::cout << "r=" << (r ? 1 : 0) << std::endl;' : 'System.out.println("r=" + (r ? 1 : 0));';
  const body = [...pre, rLine, pr].map((l) => ind + l).join("\n");
  if (lang === "java") return JAVA_MAIN(body, fn);
  return lang === "c" ? C_MAIN(body, fn) : CPP_MAIN(body, fn);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-short-circuit",
  version: "1",
  nodeIds: ["lang.ops.logical-ternary"],
  type: "output",
  subconcepts: ["short-circuit-and", "short-circuit-or"],
  languages: LANGS,
  seeds: 96,
  generate(seed) {
    const r = prng(seed + 1123);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const ops: [Op, Op] = difficulty === "easy" ? (r.chance(0.5) ? ["&&", "&&"] : ["||", "||"]) : [r.chance(0.5) ? "&&" : "||", r.chance(0.5) ? "&&" : "||"];
    const vals = [r.chance(0.5), r.chance(0.5), r.chance(0.5)];
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, ops, vals, null);
      lineTags[l] = tagLines(code[l]!, [["&&", "short-circuit-and"], [" and ", "short-circuit-and"], ["||", "short-circuit-or"], [" or ", "short-circuit-or"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, ops, vals, mm)]));
    return {
      params: { ops, vals },
      stem: `v(k, b) prints k and returns b. r = ${group(`v(1, ${vals[0]})`, `v(2, ${vals[1]})`, `v(3, ${vals[2]})`, ops, (op) => op)} (&& binds tighter than ||; the parentheses show that grouping). What is printed?`,
      difficulty,
      watchedVars: ["r"],
      code,
      lineTags,
      mutations: [
        { tag: "short-circuit-ignored", whyWrong: "This output calls every operand. && stops at the first false operand and || at the first true one, so later calls may never run.", code: mut("noShort") },
        { tag: "precedence-misread", whyWrong: "This output groups the operators strictly left to right. && binds tighter than ||, so a || b && c means a || (b && c), as the parentheses show.", code: mut("flat") },
        { tag: "eval-order-right-to-left", whyWrong: "This output evaluates the operands from right to left. && and || always evaluate their left operand first.", code: mut("rightToLeft") },
        { tag: "short-circuit-ignored", whyWrong: "This output swaps the stopping rules (&& stopping on true, || on false). && can stop only when its left side is false, || only when its left side is true.", code: mut("swapped") },
        { tag: "and-or-confused", whyWrong: "This output treats every operator as ||, stopping at the first true call. Each operator keeps its own meaning.", code: mut("allOr") },
        { tag: "and-or-confused", whyWrong: "This output treats every operator as &&, stopping at the first false call. Each operator keeps its own meaning.", code: mut("allAnd") },
      ],
      explain: (answer) => "&& binds tighter than ||. Evaluation goes left to right and stops as soon as the value is decided: a false left operand ends an &&, a true one ends an ||. Output: " + answer,
    };
  },
};
