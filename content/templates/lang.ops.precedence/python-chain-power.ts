/**
 * Output questions (Python) on rules that differ from C-family languages: a < b < c is a CHAINED comparison
 * (a < b and b < c), ** is right-associative (2 ** 3 ** 2 = 2 ** 9), unary minus binds looser than ** (-x ** 2 is
 * -(x ** 2)), and `not` binds looser than == (not a == b is not (a == b)). Wrong options are executed mutations
 * that write the misread form explicitly.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { MEDIUM_SEEDS, difficultyOf } from "@/lib/templates/kit";

type Mut = null | "chainAsPair" | "powLeft" | "negFirst";
type P = { a: number; b: number; c: number; x: number; p: number; q: number; r: number };

function program(v: P, m: Mut): string {
  const chain = m === "chainAsPair" ? "(a < b) < c" : "a < b < c";
  const pow = m === "powLeft" ? "(p ** q) ** r" : "p ** q ** r";
  const neg = m === "negFirst" ? "(-x) ** 2" : "-x ** 2";
  return [`a, b, c = ${v.a}, ${v.b}, ${v.c}`, `x, p, q, r = ${v.x}, ${v.p}, ${v.q}, ${v.r}`, `print(${chain}, ${pow}, ${neg}, not a == b)`].join("\n");
}

export const template: Template = {
  id: "tpl-python-chain-power",
  version: "1",
  nodeIds: ["lang.ops.precedence"],
  type: "output",
  subconcepts: ["python-chained-comparison", "python-power-right-assoc", "unary-precedence"],
  languages: ["python"],
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 1093);
    const difficulty = difficultyOf(seed);
    // a < b but b >= c, and c > 1: the chain is False while (a < b) < c is True < c → 1 < c → True
    const a = r.int(1, 5), b = a + r.int(1, 5), c = r.int(2, b);
    const v: P = { a, b, c, x: r.int(2, 9), p: 2, q: r.int(2, 3), r: difficulty === "easy" ? 2 : r.int(2, 3) };
    const code = { python: program(v, null) };
    const lineTags = { python: tagLines(code.python, [["a < b < c", "python-chained-comparison"], ["p ** q ** r", "python-power-right-assoc"], ["-x ** 2", "unary-precedence"]]) };
    const mut = (m: Mut) => ({ python: program(v, m) });
    return {
      params: v,
      stem: `a, b, c = ${a}, ${b}, ${c} and x, p, q, r = ${v.x}, ${v.p}, ${v.q}, ${v.r}. What does print(a < b < c, p ** q ** r, -x ** 2, not a == b) show?`,
      difficulty,
      watchedVars: ["a", "b", "c", "x"],
      code,
      lineTags,
      mutations: [
        { tag: "python-chained-comparison", whyWrong: `This output evaluates (a < b) < c, i.e. True < ${c}. Python chains comparisons: a < b < c means a < b and b < c, and ${b} < ${c} is false.`, code: mut("chainAsPair") },
        { tag: "python-power-assoc", whyWrong: `This output groups ** from the left. ** is right-associative: p ** q ** r = p ** (q ** r) = 2 ** ${v.q ** v.r}.`, code: mut("powLeft") },
        { tag: "unary-minus-power", whyWrong: `This output squares -x. ** binds tighter than unary minus, so -x ** 2 = -(x ** 2) = ${-(v.x ** 2)}.`, code: mut("negFirst") },
      ],
      explain: (answer) => `a < b < c is ${a} < ${b} and ${b} < ${c}; ** groups right to left; -x ** 2 negates the square; not applies after ==. Output: ${answer}`,
    };
  },
};
