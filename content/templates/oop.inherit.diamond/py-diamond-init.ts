/**
 * Output questions (Python) on initialising a diamond D(B, C) over A. With explicit parent calls
 * (B.__init__ calls A.__init__(self), and so do C and D for both parents) A's initialiser runs TWICE; with
 * cooperative super().__init__() every class runs once, in MRO order D, B, C, A. Each __init__ logs its letter
 * on entry and counts A's runs. The answer comes from execution; wrong options print what each misreading
 * predicts: a single A assumed with explicit calls, A run twice assumed with super(), and a depth-first order.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { MEDIUM_SEEDS, difficultyOf, literal } from "@/lib/templates/kit";

type P = { coop: boolean; k: number };

function program(p: P): string {
  const up = (parent: string) => (p.coop ? "super().__init__()" : `${parent}.__init__(self)`);
  return [
    "log, runs = [], 0",
    "class A:",
    "    def __init__(self):",
    "        global runs",
    '        log.append("A")',
    `        runs += ${p.k}`,
    "class B(A):",
    "    def __init__(self):",
    '        log.append("B")',
    `        ${up("A")}`,
    "class C(A):",
    "    def __init__(self):",
    '        log.append("C")',
    `        ${up("A")}`,
    "class D(B, C):",
    "    def __init__(self):",
    '        log.append("D")',
    ...(p.coop ? ["        super().__init__()"] : ["        B.__init__(self)", "        C.__init__(self)"]),
    "D()",
    'print("".join(log), runs, "".join(k.__name__ for k in D.__mro__[:-1]))',
  ].join("\n");
}

export const template: Template = {
  id: "tpl-py-diamond-init",
  version: "1",
  nodeIds: ["oop.inherit.diamond"],
  type: "output",
  subconcepts: ["diamond-problem", "diamond-ctor-count"],
  languages: ["python"],
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 7451);
    const difficulty = difficultyOf(seed);
    const p: P = { coop: r.chance(0.5), k: r.int(1, 9) * (difficulty === "easy" ? 1 : 10) + r.int(0, 9) };
    const code = { python: program(p) };
    const lineTags = { python: tagLines(code.python, [["super().__init__()", "diamond-problem"], ["A.__init__(self)", "diamond-ctor-count"]]) };
    const mro = "DBCA";
    const truthLog = p.coop ? "DBCA" : "DBACA";
    const lit = (log: string, runs: number, m = mro) => ({ python: literal("python", `${log} ${runs} ${m}`) });
    return {
      params: p,
      stem: `class D(B, C), where B and C both extend A. Each __init__ logs its letter; A's also adds ${p.k} to runs. ${p.coop ? "Every __init__ calls super().__init__()." : "B and C call A.__init__(self) explicitly, and D calls B.__init__(self) then C.__init__(self)."} After D(), the program prints the log, runs and D's MRO (without object). What is printed?`,
      difficulty,
      watchedVars: ["log", "runs"],
      code,
      lineTags,
      mutations: p.coop
        ? [
          { tag: "diamond-base-twice", whyWrong: "This output runs A twice. With cooperative super(), each class in the MRO D, B, C, A runs exactly once: B's super() goes to C, not to A.", code: lit("DBACA", 2 * p.k) },
          { tag: "mro-depth-first", whyWrong: "This output follows B all the way to A before C (depth first). Python's C3 MRO puts A after both B and C: D, B, C, A.", code: lit("DBA", p.k, "DBAC") },
          { tag: "super-is-parent", whyWrong: "This output treats super() in B as 'B's parent A', so C is never reached. super() means 'next class in the object's MRO', which after B is C.", code: lit("DBA", p.k) },
        ]
        : [
          { tag: "diamond-single-copy-assumed", whyWrong: "This output runs A once. Explicit A.__init__(self) calls in B and in C each run A's initialiser, so it runs twice.", code: lit("DBCA", p.k) },
          { tag: "mro-depth-first", whyWrong: "This output gives the MRO as D, B, A, C (depth first). C3 linearisation keeps A after both of its subclasses: D, B, C, A.", code: lit(truthLog, 2 * p.k, "DBAC") },
          { tag: "base-ctor-order-reversed", whyWrong: "This output logs each base before its subclass, as if base initialisers ran first. Each __init__ here logs on entry and only then calls the parent, so D logs first.", code: lit("ABACD", 2 * p.k) },
        ],
      explain: (answer) => (p.coop ? "super() follows the MRO D → B → C → A, so each initialiser runs once." : "Explicit parent calls ignore the MRO: D runs B (which runs A) and then C (which runs A again).") + ` Output: ${answer}`,
    };
  },
};
