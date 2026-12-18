/**
 * Output questions on Python closures. Line 1: lambdas created in a loop all see the loop variable's FINAL value
 * (late binding). Line 2: the default-argument version (i=i) captures each value at creation. Line 3: two counters
 * from a factory with nonlocal each keep their own state. Wrong options are executed mutations: binding at
 * creation assumed for line 1, the default-argument version assumed late too, counters sharing one state,
 * a closure assumed to copy its variable (counter never advances).
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "earlyBind" | "defaultLate" | "shared" | "copied";

function program(n: number, m: number, calls: ("c1" | "c2")[], mut: Mut): string {
  const counter = mut === "shared"
    ? ["count = 0", "def make_counter():", "    def inc():", "        global count", "        count += 1", "        return count", "    return inc"]
    : mut === "copied"
      ? ["def make_counter():", "    n = 0", "    def inc():", "        return n + 1", "    return inc"]
      : ["def make_counter():", "    n = 0", "    def inc():", "        nonlocal n", "        n += 1", "        return n", "    return inc"];
  return [
    `fs = [${mut === "earlyBind" ? "lambda i=i: i * " + m : "lambda: i * " + m} for i in range(${n})]`,
    `gs = [${mut === "defaultLate" ? "lambda: i * " + m : "lambda i=i: i * " + m} for i in range(${n})]`,
    "print(*[f() for f in fs])",
    "print(*[g() for g in gs])",
    ...counter,
    "c1, c2 = make_counter(), make_counter()",
    `print(*[${calls.map((c) => `${c}()`).join(", ")}])`,
  ].join("\n");
}

export const template: Template = {
  id: "tpl-late-binding",
  version: "1",
  nodeIds: ["lang.scope.closures"],
  type: "output",
  subconcepts: ["closure-capture", "late-binding-closures", "nonlocal-keyword"],
  languages: ["python"] as Lang[],
  seeds: 60,
  generate(seed) {
    const r = prng(seed + 4433);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const n = r.int(3, 5), m = r.int(2, 9);
    const k = { easy: 3, medium: 4, hard: 5, exam_plus: 5 }[difficulty];
    const calls = Array.from({ length: k }, () => (r.chance(0.5) ? "c1" : "c2") as "c1" | "c2");
    if (!calls.includes("c1") || !calls.includes("c2")) return null;
    const code = { python: program(n, m, calls, null) };
    const mut = (mm: Mut) => ({ python: program(n, m, calls, mm) });
    return {
      params: { n, m, calls },
      stem: `fs holds lambda: i * ${m} and gs holds lambda i=i: i * ${m}, each built for i in range(${n}); then each list is called in order. Two counters come from a factory using nonlocal and are called as ${calls.join(", ")}. What is printed?`,
      difficulty,
      watchedVars: ["i", "n"],
      code,
      lineTags: { python: tagLines(code.python, [["lambda: i", "late-binding-closures"], ["lambda i=i", "closure-capture"], ["nonlocal n", "nonlocal-keyword"]]) },
      mutations: [
        { tag: "late-binding-missed", whyWrong: `This output gives each lambda in fs the i it was created with. A closure looks i up when it is CALLED; by then the loop has finished, so every fs lambda sees i = ${n - 1}.`, code: mut("earlyBind") },
        { tag: "late-binding-missed", whyWrong: "This output makes the gs lambdas late-bound too. A default argument (i=i) is evaluated when the lambda is created, so each one keeps its own i.", code: mut("defaultLate") },
        { tag: "closure-shared-state", whyWrong: "This output lets both counters share one count. Each call to make_counter() creates a new n, so c1 and c2 count independently.", code: mut("shared") },
        { tag: "closure-shared-state", whyWrong: "This output never advances a counter, as if the closure held a copy of n. With nonlocal, inc() updates the enclosing n, so each counter keeps counting up.", code: mut("copied") },
      ],
      explain: (answer) => `fs: late binding — every lambda reads i after the loop, i = ${n - 1}. gs: i=i is evaluated at creation, giving 0 … ${n - 1}. Each make_counter() call has its own n, updated through nonlocal. Output:\n${answer}`,
    };
  },
};
