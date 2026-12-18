/**
 * Output questions on integer division and remainder with negative operands. C, C++ and Java truncate the
 * quotient toward zero, so a % b takes the sign of a; Python's // floors, so a % b takes the sign of b.
 * Two (a, b) pairs are evaluated. Wrong options are executed mutations: the other language family's
 * convention, a remainder assumed non-negative, a floating-point quotient, floor quotient mixed with the
 * truncating remainder.
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "other" | "absRem" | "floatQ" | "mixed";

function cLike(lang: Lang, pairs: [number, number][], mut: Mut): string {
  const ind = lang === "java" ? "        " : "    ";
  const floorQ = (a: string, b: string) => `(${a} / ${b} - ((${a} % ${b} != 0 && ((${a} < 0) != (${b} < 0))) ? 1 : 0))`;
  const lines: string[] = [];
  pairs.forEach(([a, b], i) => {
    const A = `a${i}`, B = `b${i}`;
    lines.push(`int ${A} = ${a}, ${B} = ${b};`);
    let q = `${A} / ${B}`, r = `${A} % ${B}`;
    if (mut === "other") { q = floorQ(A, B); r = `(${A} - ${B} * ${floorQ(A, B)})`; }
    if (mut === "mixed") q = floorQ(A, B);
    if (mut === "absRem") r = `(${r} < 0 ? -(${r}) : ${r})`;
    const isFloat = mut === "floatQ";
    const qexpr = isFloat ? `(double) ${A} / ${B}` : q;
    if (lang === "c") lines.push(`printf("${i ? " " : ""}${isFloat ? "%.2f" : "%d"} %d", ${qexpr}, ${r});`);
    else if (lang === "cpp") lines.push(isFloat ? `std::printf("${i ? " " : ""}%.2f %d", ${qexpr}, ${r});` : `std::cout << "${i ? " " : ""}" << (${qexpr}) << " " << (${r});`);
    else lines.push(isFloat ? `System.out.print(String.format("${i ? " " : ""}%.2f %d", ${qexpr}, ${r}));` : `System.out.print("${i ? " " : ""}" + (${qexpr}) + " " + (${r}));`);
  });
  lines.push(lang === "c" ? 'printf("\\n");' : lang === "cpp" ? "std::cout << std::endl;" : "System.out.println();");
  const body = lines.map((l) => ind + l).join("\n");
  return lang === "c" ? C_MAIN(body) : lang === "cpp" ? CPP_MAIN(body, "", "#include <cstdio>\n#include <iostream>") : JAVA_MAIN(body);
}

function python(pairs: [number, number][], mut: Mut): string {
  const parts: string[] = [];
  const lines: string[] = [];
  pairs.forEach(([a, b], i) => {
    lines.push(`a${i}, b${i} = ${a}, ${b}`);
    const A = `a${i}`, B = `b${i}`;
    let q = `${A} // ${B}`, r = `${A} % ${B}`;
    if (mut === "other") { q = `int(${A} / ${B})`; r = `(${A} - ${B} * int(${A} / ${B}))`; }
    if (mut === "mixed") r = `(${A} - ${B} * int(${A} / ${B}))`;
    if (mut === "absRem") r = `abs(${r})`;
    if (mut === "floatQ") q = `format(${A} / ${B}, ".2f")`;
    parts.push(`{${q}} {${r}}`);
  });
  return [...lines, `print(f"${parts.join(" ")}")`].join("\n");
}

function program(lang: Lang, pairs: [number, number][], mut: Mut): string {
  return lang === "python" ? python(pairs, mut) : cLike(lang, pairs, mut);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-div-mod-signs",
  version: "1",
  nodeIds: ["lang.ops.int-div-mod"],
  type: "output",
  subconcepts: ["int-division-truncation", "python-floor-division", "mod-sign-c-java", "mod-sign-python"],
  languages: LANGS,
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 1470);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const mk = (sa: number, sb: number): [number, number] => {
      const b = sb * r.int(2, 5);
      let a = sa * r.int(7, 29);
      if (a % b === 0) a += sa;
      return [a, b];
    };
    const pairs: [number, number][] = difficulty === "easy" ? [mk(-1, 1), mk(1, 1)]
      : difficulty === "medium" ? [mk(-1, 1), mk(1, -1)]
        : [mk(-1, -1), [mk(1, -1), mk(-1, 1)][r.int(0, 1)]];
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, pairs, null);
      lineTags[l] = tagLines(code[l]!, [["/ b", "int-division-truncation"], ["// b", "python-floor-division"], ["% b", "mod-sign-c-java"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, pairs, mm)]));
    return {
      params: { pairs },
      stem: `For each pair (a, b) — ${pairs.map(([a, b]) => `(${a}, ${b})`).join(" and ")} — the program prints the integer quotient (C/C++/Java a / b, Python a // b) and the remainder a % b. What is printed?`,
      difficulty,
      watchedVars: [],
      code,
      lineTags,
      mutations: [
        { tag: "div-truncation-direction", whyWrong: "This output uses the other language family's rule. C, C++ and Java truncate toward zero (remainder has a's sign); Python floors (remainder has b's sign).", code: mut("other") },
        { tag: "modulo-negative", whyWrong: "This output makes every remainder non-negative. With a negative operand the remainder can be negative: it follows a's sign in C/C++/Java and b's sign in Python.", code: mut("absRem") },
        { tag: "int-vs-float-division", whyWrong: "This output shows a fractional quotient. Dividing two ints gives an integer quotient.", code: mut("floatQ") },
        { tag: "div-truncation-direction", whyWrong: "This output mixes the rules: the quotient and remainder always satisfy a == (a / b) * b + a % b, so a floored quotient needs the matching floored remainder (and a truncated one the truncated remainder).", code: mut("mixed") },
      ],
      explain: (answer) => "Quotient and remainder always satisfy a = q·b + r. C/C++/Java choose q truncated toward zero (r has a's sign); Python chooses q = floor(a/b) (r has b's sign). Output: " + answer,
    };
  },
};
