/**
 * Output questions on the dangling else. C++/Java: `if (a > p) if (b > q) r = 1; else r = 2;` — the else belongs
 * to the NEAREST if, whatever the indentation suggests; when a <= p nothing is assigned and r keeps its initial 0.
 * Python has no ambiguity: indentation decides, and the program mirrors the C-family meaning explicitly. Several
 * (a, b) pairs are run. (C++ variants are omitted: gcc -Wall flags the construct with -Wdangling-else.) Wrong options print what each misreading predicts: the else attached to the outer if,
 * both branches running, and the inner test treated as `>=`.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { MEDIUM_SEEDS, cppProg, difficultyOf, javaProg, literal } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type P = { p: number; q: number; pairs: [number, number][] };

// C++ is left out: GCC's -Wall warns about this exact construct (-Wdangling-else), and warnings are rejected.
const LANGS3: Lang[] = ["java", "python"];

function program(lang: Lang, v: P): string {
  if (lang === "python") {
    return [
      "def f(a, b):",
      "    r = 0",
      `    if a > ${v.p}:`,
      `        if b > ${v.q}:`,
      "            r = 1",
      "        else:",
      "            r = 2",
      "    return r",
      `print(${v.pairs.map(([a, b]) => `f(${a}, ${b})`).join(", ")})`,
    ].join("\n");
  }
  const java = lang === "java";
  const fn = [
    `${java ? "    static " : ""}int f(int a, int b) {`,
    `${java ? "    " : ""}    int r = 0;`,
    `${java ? "    " : ""}    if (a > ${v.p})`,
    `${java ? "    " : ""}        if (b > ${v.q}) r = 1;`,
    `${java ? "    " : ""}    else r = 2;`,
    `${java ? "    " : ""}    return r;`,
    `${java ? "    " : ""}}`,
  ].join("\n");
  const calls = v.pairs.map(([a, b]) => `f(${a}, ${b})`);
  const lines = [java ? `System.out.println(${calls.join(' + " " + ')});` : `std::cout << ${calls.join(' << " " << ')} << std::endl;`];
  return java ? javaProg(lines, fn) : cppProg(lines, fn);
}

export const template: Template = {
  id: "tpl-dangling-else",
  version: "1",
  nodeIds: ["lang.control.if-else"],
  type: "output",
  subconcepts: ["dangling-else", "if-else-chain", "python-elif-indent"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 5233);
    const difficulty = difficultyOf(seed);
    const p = r.int(2, 8), q = r.int(2, 8);
    const pick = (aBig: boolean, bBig: boolean, eq = false): [number, number] => [aBig ? p + r.int(1, 5) : p - r.int(0, 2), eq ? q : bBig ? q + r.int(1, 5) : q - r.int(1, 2)];
    const pairs: [number, number][] = r.shuffle([pick(true, true), pick(true, false, difficulty !== "easy"), pick(false, true), pick(false, false)]).slice(0, difficulty === "easy" ? 3 : 4);
    if (!pairs.some(([a]) => a <= p) || !pairs.some(([a, b]) => a > p && b <= q)) return null;
    const v: P = { p, q, pairs };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, v);
      lineTags[l] = tagLines(code[l]!, [["else r = 2", "dangling-else"], ["        else:", "python-elif-indent"], [`if (a > ${p})`, "if-else-chain"], [`if a > ${p}:`, "if-else-chain"]]);
    }
    const outer = (a: number, b: number) => (a > p ? (b > q ? 1 : 0) : 2);
    const both = (a: number, b: number) => (a > p ? 2 : 0); // r = 1 then r = 2 always overwrites
    const ge = (a: number, b: number) => (a > p ? (b >= q ? 1 : 2) : 0);
    const lit = (f: (a: number, b: number) => number) => Object.fromEntries(LANGS3.map((l) => [l, literal(l, pairs.map(([a, b]) => f(a, b)).join(" "))]));
    return {
      params: v,
      stem: `r starts at 0. If a > ${p} then (if b > ${q} then r = 1 else r = 2) — in C++/Java written as \`if (a > ${p}) if (b > ${q}) r = 1; else r = 2;\` with the else indented under the outer if. What does the program print for ${pairs.map(([a, b]) => `(a, b) = (${a}, ${b})`).join(", ")}?`,
      difficulty,
      watchedVars: ["a", "b", "r"],
      code,
      lineTags,
      mutations: [
        { tag: "dangling-else-outer", whyWrong: "This output attaches the else to the OUTER if, following the indentation. In C++/Java an else belongs to the nearest unmatched if; indentation means nothing to the compiler.", code: lit(outer) },
        { tag: "if-chain-all-run", whyWrong: "This output runs the else branch after the if branch. Exactly one of the two branches runs.", code: lit(both) },
        { tag: "comparison-boundary", whyWrong: `This output treats b > ${q} as b >= ${q}. When b equals ${q} the test is false, so r = 2.`, code: lit(ge) },
      ],
      explain: (answer) => `The else pairs with if (b > ${q}); when a <= ${p} neither assignment runs and r stays 0. Output: ${answer}`,
    };
  },
};
