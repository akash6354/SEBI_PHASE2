/**
 * Trace questions on Python closures: make(step) returns add(), which keeps a running total with nonlocal; two
 * counters are called in an interleaved order; then lambdas built in a loop are called. Wrong options are
 * executed mutations: one total shared by every counter, lambdas that remember the loop value, and a total that
 * restarts on every call.
 */
import { programTemplate } from "@/lib/templates/kit";

type P = { start: number; s1: number; s2: number; seq: string[]; K: number; N: number };

function program(_lang: string, p: P, mut: string | null): string {
  const factory = mut === "shared"
    ? ["total = " + p.start, "", "", "def make(step):", "    def add():", "        global total", "        total += step", "        return total", "    return add"]
    : mut === "reset"
      ? ["def make(step):", `    total = ${p.start}`, "    def add():", "        return total + step", "    return add"]
      : ["def make(step):", `    total = ${p.start}`, "    def add():", "        nonlocal total", "        total += step", "        return total", "    return add"];
  return [
    ...factory,
    "",
    "",
    `a, b = make(${p.s1}), make(${p.s2})`,
    `out = [${p.seq.map((s) => `${s}()`).join(", ")}]`,
    `fs = [${mut === "earlyBind" ? `lambda i=i: i * ${p.K}` : `lambda: i * ${p.K}`} for i in range(${p.N})]`,
    "print(*out, fs[0](), fs[-1]())",
  ].join("\n");
}

export const template = programTemplate<P>({
  id: "tpl-closure-counters",
  nodeIds: ["lang.scope.closures"],
  type: "trace",
  subconcepts: ["closure-capture", "late-binding-closures", "nonlocal-keyword"],
  languages: ["python"],
  salt: 1553,
  build(r, difficulty) {
    const len = { easy: 3, medium: 4, hard: 5, exam_plus: 6 }[difficulty];
    const seq = Array.from({ length: len }, () => r.pick(["a", "b"]));
    if (!seq.includes("a") || !seq.includes("b") || seq.filter((s) => s === "a").length < 2) return null;
    return { start: r.int(0, 5), s1: r.int(1, 4), s2: r.int(5, 9), seq, K: r.int(2, 5), N: r.int(3, 5) };
  },
  program,
  stem: (p) => `make(step) starts total at ${p.start} and returns add(), which does nonlocal total; total += step; return total. With a, b = make(${p.s1}), make(${p.s2}), the calls ${p.seq.map((s) => s + "()").join(", ")} are collected, then fs = [lambda: i * ${p.K} for i in range(${p.N})] and fs[0](), fs[-1]() are printed after them. What is printed?`,
  watchedVars: ["total", "out"],
  lineTags: [["nonlocal total", "nonlocal-keyword"], ["return add", "closure-capture"], ["lambda", "late-binding-closures"]],
  mutations: () => [
    { mut: "shared", tag: "closure-shared-state", whyWrong: "This output lets a and b share one total. Each call of make creates a new scope, so every counter has its own total." },
    { mut: "earlyBind", tag: "late-binding-missed", whyWrong: "This output gives each lambda the value of i when it was made. A closure looks up i when it is CALLED, after the loop has finished." },
    { mut: "reset", tag: "static-local-reset", whyWrong: "This output restarts the total on every call. With nonlocal, the closure's total persists between calls." },
  ],
  explain: (p, answer) => `a and b each keep their own total (start ${p.start}) across calls. All the lambdas share the loop variable i, which ends at ${p.N - 1}, so fs[0]() and fs[-1]() are both ${(p.N - 1) * p.K}. Output: ${answer}`,
});
