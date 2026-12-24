/**
 * Trace questions on bit tricks for a positive x: counting set bits with x &= x − 1, the lowest set bit x & −x,
 * x << k and ~x (two's complement, = −x − 1). Wrong options are executed mutations: ~x taken as −x, the shift taken
 * as multiplication by k, and x & (x − 1) taken as the lowest set bit.
 */
import { cppProg, javaProg, programTemplate } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type P = { x: number; k: number };

function program(lang: Lang, p: P, mut: string | null): string {
  const low = mut === "lowWrong" ? "x & (x - 1)" : "x & -x";
  const shl = mut === "shiftMul" ? `x * ${p.k}` : `x << ${p.k}`;
  const not = mut === "notNeg" ? "-x" : "~x";
  if (lang === "python") {
    return [
      `x = ${p.x}`,
      "y, bits = x, 0",
      "while y:",
      "    y &= y - 1",
      "    bits += 1",
      `print(bits, ${low}, ${shl}, ${not})`,
    ].join("\n");
  }
  const body = [
    `int x = ${p.x};`,
    "int y = x, bits = 0;",
    "while (y != 0) { y &= y - 1; bits++; }",
    lang === "java"
      ? `System.out.println(bits + " " + (${low}) + " " + (${shl}) + " " + (${not}));`
      : `std::cout << bits << " " << (${low}) << " " << (${shl}) << " " << (${not}) << std::endl;`,
  ];
  return lang === "java" ? javaProg(body) : cppProg(body);
}

export const template = programTemplate<P>({
  id: "tpl-bit-tricks-trace",
  nodeIds: ["lang.ops.bitwise"],
  type: "trace",
  subconcepts: ["bit-tricks", "left-shift", "bit-not-twos-complement"],
  languages: ["cpp", "java", "python"],
  salt: 8111,
  build(r, difficulty) {
    const hi = { easy: 31, medium: 127, hard: 1023, exam_plus: 65535 }[difficulty];
    const x = r.int(6, hi);
    if ((x & (x - 1)) === 0) return null;
    return { x, k: r.int(2, 4) };
  },
  program,
  stem: (p) => `For x = ${p.x}, the program counts the set bits by repeating y &= y − 1 until y is 0, then prints the count, x & −x, x << ${p.k} and ~x. What is printed?`,
  watchedVars: ["y", "bits"],
  lineTags: [["y - 1", "bit-tricks"], ["<< ", "left-shift"], ["~x", "bit-not-twos-complement"]],
  mutations: (p) => [
    { mut: "notNeg", tag: "bitwise-not-value", whyWrong: `This output takes ~x as −x. In two's complement ~x flips every bit, which equals −x − 1 = ${-p.x - 1}.` },
    { mut: "shiftMul", tag: "shift-arithmetic", whyWrong: `This output multiplies by ${p.k}. x << ${p.k} multiplies by 2^${p.k} = ${2 ** p.k}.` },
    { mut: "lowWrong", tag: "bit-trick-misread", whyWrong: "This output uses x & (x − 1), which CLEARS the lowest set bit. The lowest set bit itself is x & −x." },
  ],
  explain: (p, answer) => `y &= y − 1 removes one set bit per pass, so the passes count the 1-bits. x & −x keeps only the lowest 1-bit; x << ${p.k} is x·2^${p.k}; ~x = −x − 1. Output: ${answer}`,
});
