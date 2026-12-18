/**
 * Output questions on binary floating point (IEEE double in all four languages):
 *   e1: 0.1 + 0.2 == 0.3 → no;  e2: adding 0.1 k times == k / 10.0 → (usually) no;
 *   e3: a / b * 2.0 with ints a, b → the integer division happens first;
 *   e4: (int)(x * 100) for a decimal x such as 0.29 → truncates 28.999… to 28;
 *   e5: |sum − k/10| < 1e-9 → yes.
 * Booleans are printed as yes/no so every language prints the same text. Wrong options are executed mutations:
 * decimal-exact comparisons, a floating-point division for e3, rounding instead of truncating for e4.
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type P = { k: number; a: number; b: number; x: number };
type Mut = null | "exact" | "floatDiv" | "rounds";

function cLike(lang: Lang, p: P, mut: Mut): string {
  const ind = lang === "java" ? "        " : "    ";
  const yn = (c: string) => `(${c} ? "yes" : "no")`;
  const eq = (l: string, r: string) => (mut === "exact" ? `(${l} - ${r} < 1e-9 && ${r} - ${l} < 1e-9)` : `${l} == ${r}`);
  const e3 = mut === "floatDiv" ? `(double) ${p.a} / ${p.b} * 2.0` : `${p.a} / ${p.b} * 2.0`;
  const e4 = mut === "rounds" ? `(int) (x * 100 + 0.5)` : "(int) (x * 100)";
  const lines = [
    "double s = 0.0;",
    `for (int i = 0; i < ${p.k}; i++) s += 0.1;`,
    `double x = ${p.x};`,
    `${lang === "java" ? "String" : "const char *"} e1 = ${yn(eq("0.1 + 0.2", "0.3"))};`,
    `${lang === "java" ? "String" : "const char *"} e2 = ${yn(eq("s", `${p.k} / 10.0`))};`,
    `double e3 = ${e3};`,
    `int e4 = ${e4};`,
    `${lang === "java" ? "String" : "const char *"} e5 = ${yn(`(s - ${p.k} / 10.0 < 1e-9 && ${p.k} / 10.0 - s < 1e-9)`)};`,
    lang === "c" ? 'printf("%s %s %.1f %d %s\\n", e1, e2, e3, e4, e5);'
      : lang === "cpp" ? 'std::printf("%s %s %.1f %d %s\\n", e1, e2, e3, e4, e5);'
        : 'System.out.println(e1 + " " + e2 + " " + String.format("%.1f", e3) + " " + e4 + " " + e5);',
  ];
  const body = lines.map((l) => ind + l).join("\n");
  return lang === "c" ? C_MAIN(body) : lang === "cpp" ? CPP_MAIN(body, "", "#include <cstdio>") : JAVA_MAIN(body);
}

function python(p: P, mut: Mut): string {
  const eq = (l: string, r: string) => (mut === "exact" ? `abs(${l} - ${r}) < 1e-9` : `${l} == ${r}`);
  const yn = (c: string) => `("yes" if ${c} else "no")`;
  return [
    "s = 0.0",
    `for _ in range(${p.k}):`,
    "    s += 0.1",
    `x = ${p.x}`,
    `e1 = ${yn(eq("0.1 + 0.2", "0.3"))}`,
    `e2 = ${yn(eq("s", `${p.k} / 10.0`))}`,
    mut === "floatDiv" ? `e3 = ${p.a} / ${p.b} * 2.0` : `e3 = ${p.a} // ${p.b} * 2.0`,
    mut === "rounds" ? "e4 = int(x * 100 + 0.5)" : "e4 = int(x * 100)",
    `e5 = ${yn(`abs(s - ${p.k} / 10.0) < 1e-9`)}`,
    'print(f"{e1} {e2} {e3:.1f} {e4} {e5}")',
  ].join("\n");
}

function program(lang: Lang, p: P, mut: Mut): string {
  return lang === "python" ? python(p, mut) : cLike(lang, p, mut);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-float-traps",
  version: "1",
  nodeIds: ["lang.types.float"],
  type: "output",
  subconcepts: ["float-representation", "float-equality", "int-float-mixing", "float-formatting"],
  languages: LANGS,
  seeds: 80,
  generate(seed) {
    const r = prng(seed + 7070);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const k = r.int(3, 10);
    const b = r.int(2, 4);
    let a = r.int(5, 19);
    if (a % b === 0) a += 1;
    const x = [0.29, 0.57, 0.58, 1.15, 2.01, 4.35, 0.07][r.int(0, 6)];
    const p: P = { k, a, b, x };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["0.1 + 0.2", "float-equality"], ["s += 0.1", "float-representation"], ["* 2.0", "int-float-mixing"], ["x * 100", "float-representation"], ["%.1f", "float-formatting"], [":.1f", "float-formatting"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, p, mm)]));
    return {
      params: p,
      stem: `The program prints: 0.1 + 0.2 == 0.3 (yes/no); whether adding 0.1 ${k} times equals ${k}/10.0 exactly; ${a} / ${b} * 2.0 with int ${a} and ${b} (Python ${a} // ${b} * 2.0), to one decimal; (int)(${x} * 100); and whether the sum is within 1e-9 of ${k}/10.0. What is printed?`,
      difficulty,
      watchedVars: ["s", "x"],
      code,
      lineTags,
      mutations: [
        { tag: "float-exact-equality", whyWrong: "This output treats decimal fractions as exact. 0.1, 0.2 and 0.3 are stored as nearby binary fractions, so == on computed doubles is usually false; compare with a tolerance instead.", code: mut("exact") },
        { tag: "int-vs-float-division", whyWrong: `This output divides ${a} by ${b} as doubles. Both are ints, so ${a} / ${b} is integer division (${Math.trunc(a / b)}) before it meets 2.0.`, code: mut("floatDiv") },
        { tag: "conversion-rounds", whyWrong: `This output rounds ${x} * 100 to the nearest integer. The product is stored as a value just below the decimal result (for example 28.999…), and converting to int truncates it.`, code: mut("rounds") },
      ],
      explain: (answer) => "Most decimal fractions are not exact in binary, so sums drift slightly and == fails; a tolerance test works. Integer operands divide as integers before mixing with a double, and converting a double to int truncates the slightly-low value. Output: " + answer,
    };
  },
};
