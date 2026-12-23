/**
 * Output questions on iterative fast exponentiation by the bits of n: while n > 0, if n is odd multiply the result
 * by the current base; square the base; halve n. Everything is reduced mod m. The program prints the result and
 * the number of multiplications (result updates + squarings). Wrong options are executed mutations: multiplying
 * on EVEN bits, a linear loop of n multiplications, and the squarings left out of the count.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "evenBits" | "linear" | "noSquareCount";
type P = { b: number; n: number; m: number };

function program(lang: Lang, p: P, mu: Mut): string {
  const odd = mu === "evenBits" ? "n % 2 == 0" : "n % 2 == 1";
  const mod = (e: string) => `${e} % m`;
  const sq = mu === "noSquareCount" ? "" : "mults += 1";
  if (lang === "python") {
    const loop = mu === "linear"
      ? ["for _ in range(n):", "    r = r * b % m", "    mults += 1"]
      : ["while n > 0:", `    if ${odd}:`, `        r = ${mod("r * b")}`, "        mults += 1", `    b = ${mod("b * b")}`, ...(sq ? [`    ${sq}`] : []), "    n //= 2"];
    return [`b, n, m = ${p.b}, ${p.n}, ${p.m}`, "r, mults = 1, 0", ...loop, "print(r, mults)"].join("\n");
  }
  const java = lang === "java";
  const loop = mu === "linear"
    ? ["for (long i = 0; i < n; i++) { r = r * b % m; mults++; }"]
    : [`while (n > 0) { if (${odd}) { r = ${mod("r * b")}; mults++; } b = ${mod("b * b")};${sq ? " mults++;" : ""} n /= 2; }`];
  const lines = [`long b = ${p.b}, n = ${p.n}, m = ${p.m}, r = 1, mults = 0;`, ...loop, java ? 'System.out.println(r + " " + mults);' : 'std::cout << r << " " << mults << std::endl;'];
  return java ? javaProg(lines) : cppProg(lines);
}

export const template: Template = {
  id: "tpl-binary-exp",
  version: "1",
  nodeIds: ["algo.dc.power"],
  type: "output",
  subconcepts: ["fast-power-iterative", "modular-power", "power-multiplication-count"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 9461);
    const difficulty = difficultyOf(seed);
    const n = r.int(5, { easy: 15, medium: 31, hard: 63, exam_plus: 127 }[difficulty]);
    const p: P = { b: r.int(2, 9), n, m: r.pick([7, 11, 13, 17, 97, 101]) };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["n % 2 == 1", "fast-power-iterative"], ["% m", "modular-power"], ["mults", "power-multiplication-count"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Iterative fast exponentiation of ${p.b}^${n} mod ${p.m}: while n > 0, if n is odd multiply r by b; then square b and halve n; everything is reduced mod ${p.m}. The program prints r and the number of multiplications (both kinds). What is printed?`,
      difficulty,
      watchedVars: ["r", "b", "n", "mults"],
      code,
      lineTags,
      mutations: [
        { tag: "power-odd-case-wrong", whyWrong: "This output multiplies r on the EVEN steps. r takes the current power of b exactly when the current bit of n (n % 2) is 1.", code: mut("evenBits") },
        { tag: "power-count-linear", whyWrong: `This output multiplies ${n} times, one per unit of the exponent. Squaring halves n each step, so only about 2·log2 ${n} multiplications are needed.`, code: mut("linear") },
        { tag: "power-squarings-uncounted", whyWrong: "This count leaves out the squarings of b. Each step squares the base once, and that is a multiplication too.", code: mut("noSquareCount") },
      ],
      explain: (answer) => `${n} in binary is ${n.toString(2)}: one squaring per bit, and a multiplication into r for each 1 bit. Output: ${answer}`,
    };
  },
};
