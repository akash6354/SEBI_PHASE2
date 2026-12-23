/**
 * Output questions on what and/or and nested ternaries evaluate to.
 *   Python: x or y returns x if x is truthy, else y; x and y returns x if x is falsy, else y — the OPERAND, not
 *   True/False. A conditional expression chains to the right: A if c1 else B if c2 else D.
 *   C++/Java: || and && yield booleans; c1 ? A : c2 ? B : D groups as c1 ? A : (c2 ? B : D).
 * The answer comes from execution; wrong options print what each misreading predicts.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg, literal } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type P = { x: number; y: number; z: number; n: number; A: number; B: number; D: number };

function program(lang: Lang, p: P): string {
  if (lang === "python") {
    return [`x, y, z, n = ${p.x}, ${p.y}, ${p.z}, ${p.n}`, `t = ${p.A} if n > 10 else ${p.B} if n > 5 else ${p.D}`, "print(x or y, z and y, x and z, t)"].join("\n");
  }
  const java = lang === "java";
  const bx = (v: string) => (java ? `(${v} != 0)` : `(${v} != 0)`);
  const lines = [
    `int x = ${p.x}, y = ${p.y}, z = ${p.z}, n = ${p.n};`,
    `int t = n > 10 ? ${p.A} : n > 5 ? ${p.B} : ${p.D};`,
    java
      ? `System.out.println((${bx("x")} || ${bx("y")}) + " " + (${bx("z")} && ${bx("y")}) + " " + (${bx("x")} && ${bx("z")}) + " " + t);`
      : `std::cout << std::boolalpha << (${bx("x")} || ${bx("y")}) << " " << (${bx("z")} && ${bx("y")}) << " " << (${bx("x")} && ${bx("z")}) << " " << t << std::endl;`,
  ];
  return java ? javaProg(lines) : cppProg(lines);
}

export const template: Template = {
  id: "tpl-and-or-ternary",
  version: "1",
  nodeIds: ["lang.ops.logical-ternary"],
  type: "output",
  subconcepts: ["python-and-or-return-operand", "ternary-nesting", "truthiness"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 6703);
    const difficulty = difficultyOf(seed);
    const x = r.chance(0.5) ? 0 : r.int(1, 9), y = r.int(1, 9), z = r.chance(0.5) ? 0 : r.int(10, 20);
    const n = r.pick([3, 7, 12]);
    const p: P = { x, y, z, n, A: r.int(100, 199), B: r.int(200, 299), D: r.int(300, 399) };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p);
      lineTags[l] = tagLines(code[l]!, [["x or y", "python-and-or-return-operand"], ["if n > 10 else", "ternary-nesting"], ["n > 10 ?", "ternary-nesting"], ["!= 0", "truthiness"]]);
    }
    const t = n > 10 ? p.A : n > 5 ? p.B : p.D;
    const tLeft = (n > 10 ? p.A : n > 5) ? p.B : p.D; // (c1 ? A : c2) ? B : D
    const pyOr = x || y, pyAnd1 = z && y, pyAnd2 = x && z;
    const tf = (b: boolean, l: Lang) => (l === "python" ? (b ? "True" : "False") : b ? "true" : "false");
    const per = (f: (l: Lang) => string | null) => Object.fromEntries(LANGS3.flatMap((l) => { const s = f(l); return s === null ? [] : [[l, literal(l, s)]]; }));
    return {
      params: p,
      stem: `x, y, z, n = ${x}, ${y}, ${z}, ${n}. Python prints x or y, z and y, x and z, and (${p.A} if n > 10 else ${p.B} if n > 5 else ${p.D}); C++/Java print the same three tests on the values compared with 0 (using || and &&) and n > 10 ? ${p.A} : n > 5 ? ${p.B} : ${p.D}. What is printed?`,
      difficulty,
      watchedVars: ["x", "y", "z", "n"],
      code,
      lineTags,
      mutations: [
        { tag: "python-and-or-bool", whyWrong: "Python: this output shows True/False for and/or. They return one of their operands: or gives the first truthy one (or the last), and gives the first falsy one (or the last).", code: per((l) => (l === "python" ? `${tf(!!pyOr, l)} ${tf(!!pyAnd1, l)} ${tf(!!pyAnd2, l)} ${t}` : null)) },
        { tag: "and-or-confused", whyWrong: "This output swaps and and or. or needs just one true side; and needs both.", code: per((l) => (l === "python" ? `${x && y} ${z || y} ${x || z} ${t}` : `${tf(!!(x && y), l)} ${tf(!!(z || y), l)} ${tf(!!(x || z), l)} ${t}`)) },
        { tag: "ternary-associativity", whyWrong: "This output groups the chained conditional from the left. It nests to the right: the second condition is tested only when the first is false.", code: per((l) => (l === "python" ? `${pyOr} ${pyAnd1} ${pyAnd2} ${tLeft}` : `${tf(!!(x || y), l)} ${tf(!!(z && y), l)} ${tf(!!(x && z), l)} ${tLeft}`)) },
        { tag: "truthiness-java-int", whyWrong: "This output treats 0 as true. Zero is falsy in Python and compares false with != 0 in C++/Java; every other number is truthy.", code: per((l) => (l === "python" ? `${x} ${y} ${z} ${t}` : `true true true ${t}`)) },
      ],
      explain: (answer, lang) => (lang === "python" ? "or/and return operands, and the chained conditional reads right to left as nested if/else." : "|| and && give booleans; the ternary chain means n > 10 ? A : (n > 5 ? B : D).") + ` Output: ${answer}`,
    };
  },
};
