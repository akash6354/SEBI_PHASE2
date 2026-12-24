/**
 * Error-class questions (Python): f(n) refers to an undefined name only in the branch n > L. f(A) (A <= L) prints
 * normally, then f(B) (B > L) raises NameError — Python finds the missing name only when that line runs. Options
 * are the OUTCOMES of running each program (outcomeLabel): wrong options come from executed mutations modelling
 * an error found before running (a SyntaxError), an error raised before any output, and the branch never taken.
 */
import { programTemplate } from "@/lib/templates/kit";

type P = { L: number; A: number; B: number; name: string };

function program(_lang: string, p: P, mut: string | null): string {
  const cond = mut === "boundary" ? `n > ${p.B}` : `n > ${p.L}`;
  const bad = mut === "syntaxCheck" ? `        return ${p.name} + n +` : `        return ${p.name} + n`;
  const calls = mut === "beforePrint" ? [`print(f(${p.B}))`, `print(f(${p.A}))`] : [`print(f(${p.A}))`, `print(f(${p.B}))`];
  return [
    "def f(n):",
    `    if ${cond}:`,
    bad,
    "    return n * 2",
    "",
    "",
    ...calls,
  ].join("\n");
}

export const template = programTemplate<P>({
  id: "tpl-python-late-name",
  nodeIds: ["lang.errors.compile-vs-runtime"],
  type: "error_class",
  subconcepts: ["python-errors-at-runtime", "runtime-error-kinds"],
  languages: ["python"],
  salt: 6131,
  classifyOutcome: true,
  build(r) {
    const L = r.int(5, 30);
    return { L, A: r.int(1, L), B: L + 1, name: r.pick(["total_count", "bonus", "rate", "limit_value"]) };
  },
  program,
  stem: (p) => `def f(n): if n > ${p.L}: return ${p.name} + n; return n * 2 — and ${p.name} is never defined. The program runs print(f(${p.A})) then print(f(${p.B})). What happens when it runs?`,
  watchedVars: ["n"],
  lineTags: [["return n * 2", "python-errors-at-runtime"]],
  mutations: () => [
    { mut: "syntaxCheck", tag: "compile-vs-runtime-confusion", whyWrong: "This expects Python to reject the program before running. An undefined name is not a syntax error; Python finds it only when that line executes." },
    { mut: "beforePrint", tag: "partial-effect-before-exception", whyWrong: "This expects the error before any output. f(A) runs first and prints; only the second call reaches the bad line." },
    { mut: "boundary", tag: "off-by-one-bound", whyWrong: "This assumes the second call stays in the safe branch. Its argument is just above the limit, so n > limit is true and the undefined name is evaluated." },
  ],
  explain: (p, answer) => `The first call takes the safe branch (${p.A} ≤ ${p.L}); the second has ${p.B} > ${p.L}, evaluates ${p.name} and raises NameError at run time. Outcome: ${answer}`,
});
