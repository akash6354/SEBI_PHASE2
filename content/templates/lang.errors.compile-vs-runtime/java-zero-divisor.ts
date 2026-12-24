/**
 * Error-class questions (Java): the program prints the array length, then sums n / x over the array, one element
 * of which is 0. Integer division by zero compiles and throws ArithmeticException at run time, after the first
 * line was printed. Options are the OUTCOMES of running each program (outcomeLabel): wrong options come from
 * executed mutations modelling a compile-time check, floating-point division (Infinity), and an exception that
 * happens before anything is printed.
 */
import { javaProg, programTemplate } from "@/lib/templates/kit";

type P = { d: number[]; n: number };

function program(_lang: string, p: P, mut: string | null): string {
  const arr = mut === "compileCheck" ? `int[] d = {${p.d.map((x) => (x === 0 ? '"0"' : String(x))).join(", ")}};` : `int[] d = {${p.d.join(", ")}};`;
  const sum = mut === "floatDiv"
    ? ["double t = 0;", `for (int x : d) t += (double) ${p.n} / x;`]
    : ["int t = 0;", `for (int x : d) t += ${p.n} / x;`];
  const print = "System.out.println(d.length);";
  return javaProg([
    arr,
    ...(mut === "beforePrint" ? [...sum, print] : [print, ...sum]),
    "System.out.println(t);",
  ]);
}

export const template = programTemplate<P>({
  id: "tpl-java-zero-divisor",
  nodeIds: ["lang.errors.compile-vs-runtime"],
  type: "error_class",
  subconcepts: ["runtime-error-kinds", "compile-error-kinds"],
  languages: ["java"],
  salt: 5003,
  classifyOutcome: true,
  build(r, difficulty) {
    const len = { easy: 3, medium: 4, hard: 5, exam_plus: 6 }[difficulty];
    const d = Array.from({ length: len }, () => r.int(1, 9));
    d[r.int(1, len - 1)] = 0;
    return { d, n: r.int(10, 99) };
  },
  program,
  stem: (p) => `int[] d = {${p.d.join(", ")}}; the program prints d.length, then computes t += ${p.n} / x for every x in d (int division) and prints t. What happens when it is compiled and run?`,
  watchedVars: ["t"],
  lineTags: [["t += ", "runtime-error-kinds"]],
  mutations: () => [
    { mut: "compileCheck", tag: "compile-vs-runtime-confusion", whyWrong: "This expects the compiler to reject the division. The divisor's value is only known when the loop runs; javac compiles it, and the error happens at run time." },
    { mut: "floatDiv", tag: "int-vs-float-division", whyWrong: "This expects Infinity. That is what floating-point division by zero gives; integer division by zero throws ArithmeticException." },
    { mut: "beforePrint", tag: "partial-effect-before-exception", whyWrong: "This expects nothing to be printed. d.length is printed before the loop reaches the zero, so that line appears before the exception." },
  ],
  explain: (_p, answer) => `Dividing an int by zero is legal to compile but throws ArithmeticException when it happens; earlier output is already printed. Outcome: ${answer}`,
});
