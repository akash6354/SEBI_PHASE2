/**
 * Output questions (Python) on the missing increment operator. Python has no ++ or --: ++x is +(+x) and --x is
 * -(-x), both equal to x and neither changes x; only x += k / x -= k change the variable. Each program mixes
 * such expressions with augmented assignments and prints the variable and the results. Wrong options are
 * executed mutations: ++/-- treated as C-style increments, -- read as a single minus, augmented assignment
 * treated as having no effect.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty } from "@/lib/content/schemas";

type Mut = null | "cIncrement" | "singleMinus" | "augLost";
type Step = { kind: "expr"; v: string; e: string } | { kind: "aug"; op: "+=" | "-="; k: number };

const EXPRS = ["++x", "--x", "-+x", "+-x", "- -x", "-(-x)", "x - -K", "x + +K", "+-+x"];

function render(e: string, k: number, mut: Mut): string {
  let s = e.replace("K", String(k));
  if (mut === "cIncrement") s = s.replace("++x", "(x := x + 1)").replace("--x", "(x := x - 1)");
  if (mut === "singleMinus") s = s.replace("--x", "-x").replace("- -x", "-x").replace("-(-x)", "-x");
  return s;
}

function program(start: number, steps: Step[], k: number, mut: Mut): string {
  const lines = [`x = ${start}`];
  const vars: string[] = [];
  for (const s of steps) {
    if (s.kind === "expr") {
      lines.push(`${s.v} = ${render(s.e, k, mut)}`);
      vars.push(s.v);
    } else lines.push(mut === "augLost" ? "pass" : `x ${s.op} ${s.k}`);
  }
  lines.push(`print(x, ${vars.join(", ")})`);
  return lines.join("\n");
}

export const template: Template = {
  id: "tpl-py-plusplus",
  version: "1",
  nodeIds: ["lang.incdec.pre-post"],
  type: "output",
  subconcepts: ["python-no-increment", "incdec-in-expression"],
  languages: ["python"],
  seeds: 110,
  generate(seed) {
    const r = prng(seed + 9137);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const nExpr = { easy: 2, medium: 3, hard: 3, exam_plus: 4 }[difficulty];
    const k = r.int(2, 5);
    const start = r.int(1, 9);
    const pool = difficulty === "easy" ? ["++x", "--x", "x - -K"] : EXPRS;
    const chosen: string[] = ["++x", "--x"];
    while (chosen.length < nExpr) chosen.push(pool[r.int(0, pool.length - 1)]);
    const exprs = r.shuffle(chosen);
    const steps: Step[] = [];
    const names = ["a", "b", "c", "d"];
    exprs.forEach((e, i) => {
      steps.push({ kind: "expr", v: names[i], e });
      if (i === 0 || (difficulty !== "easy" && r.int(0, 1) === 1)) steps.push({ kind: "aug", op: r.int(0, 1) ? "+=" : "-=", k: r.int(1, 4) });
    });
    if (new Set(exprs).size !== exprs.length && difficulty === "easy") return null;
    const code = program(start, steps, k, null);
    const lineTags = { python: tagLines(code, [["++x", "python-no-increment"], ["--x", "python-no-increment"], ["x +=", "incdec-in-expression"], ["x -=", "incdec-in-expression"]]) };
    const m = (mm: Mut) => ({ python: program(start, steps, k, mm) });
    return {
      params: { start, steps, k },
      stem: `Python: x starts at ${start}. The program evaluates expressions such as ++x and --x (and x ± K with K = ${k}), with some augmented assignments in between, then prints x and the stored values. What is printed?`,
      difficulty,
      watchedVars: ["x", ...names.slice(0, exprs.length)],
      code: { python: code },
      lineTags,
      mutations: [
        { tag: "incdec-python-exists", whyWrong: "This output treats ++x and --x as C-style increments. Python has no ++ or --: ++x is +(+x) and --x is −(−x), so both equal x and x does not change.", code: m("cIncrement") },
        { tag: "double-negation-misread", whyWrong: "This output reads --x (or - -x) as a single minus. Two unary minuses cancel: −(−x) equals x.", code: m("singleMinus") },
        { tag: "incdec-side-effect-lost", whyWrong: "This output ignores the augmented assignments. x += k and x -= k really change x for every later expression.", code: m("augLost") },
      ],
      explain: (answer) => "Python has no increment operator: ++x and --x are just repeated unary plus/minus and leave x unchanged. Only x += k and x -= k modify x. Output: " + answer,
    };
  },
};
