/**
 * Output questions on bitwise operators with non-negative operands (so every shift is well defined):
 * x & y, x | y, x ^ y, x << s, x >> s, ~x (= −x − 1) and, at higher levels, x & (x − 1) (clears the lowest set
 * bit). Wrong options are executed mutations: & and | read as logical operators, ^ read as a power, << read
 * as multiplying by s, ~x read as −x.
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "logical" | "xorPow" | "shiftMul" | "notNeg";

function cLike(lang: Lang, x: number, y: number, s: number, trick: boolean, mut: Mut): string {
  const ind = lang === "java" ? "        " : "    ";
  const and = mut === "logical" ? (lang === "java" ? "((x != 0 && y != 0) ? 1 : 0)" : "(x && y)") : "(x & y)";
  const or = mut === "logical" ? (lang === "java" ? "((x != 0 || y != 0) ? 1 : 0)" : "(x || y)") : "(x | y)";
  const xor = mut === "xorPow" ? "ipow(x, y)" : "(x ^ y)";
  const shl = mut === "shiftMul" ? "(x * s)" : "(x << s)";
  const not = mut === "notNeg" ? "(-x)" : "(~x)";
  const items: [string, string][] = [["and", and], ["or", or], ["xor", xor], ["shl", shl], ["shr", "(x >> s)"], ["not", not]];
  if (trick) items.push(["low", "(x & (x - 1))"]);
  const pr = lang === "c"
    ? `printf("${items.map(([k]) => `${k}=%d`).join(" ")}\\n", ${items.map(([, e]) => e).join(", ")});`
    : lang === "cpp"
      ? `std::cout << ${items.map(([k, e], i) => `"${i ? " " : ""}${k}=" << ${e}`).join(" << ")} << std::endl;`
      : `System.out.println(${items.map(([k, e], i) => `"${i ? " " : ""}${k}=" + ${e}`).join(" + ")});`;
  const helper = mut === "xorPow" ? `${lang === "java" ? "static " : ""}int ipow(int b, int e) { int r = 1; while (e-- > 0) r *= b; return r; }` : "";
  const body = [`int x = ${x}, y = ${y}, s = ${s};`, pr].map((l) => ind + l).join("\n");
  if (lang === "java") return JAVA_MAIN(body, helper ? "    " + helper : "");
  return lang === "c" ? C_MAIN(body, helper) : CPP_MAIN(body, helper);
}

function python(x: number, y: number, s: number, trick: boolean, mut: Mut): string {
  const items: [string, string][] = [
    ["and", mut === "logical" ? "int(bool(x and y))" : "x & y"],
    ["or", mut === "logical" ? "int(bool(x or y))" : "x | y"],
    ["xor", mut === "xorPow" ? "x ** y" : "x ^ y"],
    ["shl", mut === "shiftMul" ? "x * s" : "x << s"],
    ["shr", "x >> s"],
    ["not", mut === "notNeg" ? "-x" : "~x"],
  ];
  if (trick) items.push(["low", "x & (x - 1)"]);
  return [`x, y, s = ${x}, ${y}, ${s}`, `print(f"${items.map(([k, e]) => `${k}={${e}}`).join(" ")}")`].join("\n");
}

function program(lang: Lang, x: number, y: number, s: number, trick: boolean, mut: Mut): string {
  return lang === "python" ? python(x, y, s, trick, mut) : cLike(lang, x, y, s, trick, mut);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-bit-ops",
  version: "1",
  nodeIds: ["lang.ops.bitwise"],
  type: "output",
  subconcepts: ["bit-and-or-xor", "bit-not-twos-complement", "left-shift", "bitwise-vs-logical", "bit-tricks"],
  languages: LANGS,
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 9630);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const x = r.int(5, difficulty === "easy" ? 15 : 60);
    const y = r.int(2, 3);
    const s = r.int(1, 3);
    if ((x & y) === 0 || (x & y) === 1 || (x | y) === 1 || x * s === x << s) return null;
    const trick = difficulty === "hard" || difficulty === "exam_plus";
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, x, y, s, trick, null);
      lineTags[l] = tagLines(code[l]!, [["x & y", "bit-and-or-xor"], ["~x", "bit-not-twos-complement"], ["x << s", "left-shift"], ["x & (x - 1)", "bit-tricks"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, x, y, s, trick, mm)]));
    return {
      params: { x, y, s, trick },
      stem: `x = ${x} (binary ${x.toString(2)}), y = ${y} (${y.toString(2)}), s = ${s}. The program prints x & y, x | y, x ^ y, x << s, x >> s, ~x${trick ? " and x & (x − 1)" : ""}. What is printed?`,
      difficulty,
      watchedVars: ["x", "y"],
      code,
      lineTags,
      mutations: [
        { tag: "bitwise-vs-logical", whyWrong: "This output treats & and | as logical AND/OR (giving 1 or 0). They combine the numbers bit by bit.", code: mut("logical") },
        { tag: "bit-trick-misread", whyWrong: `This output reads ^ as a power (x to the ${y}). In C, C++, Java and Python ^ is bitwise XOR.`, code: mut("xorPow") },
        { tag: "shift-arithmetic", whyWrong: `This output multiplies x by s. x << s shifts left by s bits, multiplying by 2^s (here ${2 ** s}).`, code: mut("shiftMul") },
        { tag: "bitwise-not-value", whyWrong: "This output reads ~x as −x. ~ flips every bit, which in two's complement gives −x − 1.", code: mut("notNeg") },
      ],
      explain: (answer) => `Work in binary: & keeps bits set in both, | bits set in either, ^ bits set in exactly one; << s multiplies by 2^s, >> s divides by 2^s (rounding down for non-negative x); ~x = −x − 1. Output: ${answer}`,
    };
  },
};
