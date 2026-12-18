/**
 * Output questions on conversions, all well defined in each language:
 *   t: double → int truncates toward zero ((int)x, Python int(x));
 *   q: integer division with a negative operand (C/C++/Java truncate toward zero; Python // floors);
 *   c: 'a' + k is an int in C/C++/Java (Python: ord('a') + k);
 *   n: narrowing wraps (C/C++ (unsigned char)w → w mod 256; Java (byte)v → v − 256 for 128…255;
 *      Python has no fixed-width ints, so the same bits are taken with w & 0xFF).
 * Wrong options are executed mutations: conversion rounds, the other division convention, the character
 * printed instead of its code, the value kept after narrowing.
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type P = { x: number; a: number; b: number; k: number; w: number; v: number };
type Mut = null | "rounds" | "otherDiv" | "charOut" | "keepNarrow";

function cLike(lang: Lang, p: P, mut: Mut): string {
  const ind = lang === "java" ? "        " : "    ";
  const t = mut === "rounds" ? "(int)(x < 0 ? x - 0.5 : x + 0.5)" : "(int) x";
  const q = mut === "otherDiv" ? "(a / b - ((a % b != 0 && ((a < 0) != (b < 0))) ? 1 : 0))" : "a / b";
  const narrow = lang === "java" ? (mut === "keepNarrow" ? "v" : "(byte) v") : mut === "keepNarrow" ? "w" : "(unsigned char) w";
  const lines = [
    `double x = ${p.x};`,
    `int a = ${p.a}, b = ${p.b}, k = ${p.k}, ${lang === "java" ? `v = ${p.v}` : `w = ${p.w}`};`,
    `int t = ${t};`,
    `int q = ${q};`,
    mut === "charOut" ? (lang === "java" ? "char c = (char) ('a' + k);" : "char c = (char) ('a' + k);") : "int c = 'a' + k;",
    `int n = ${narrow};`,
  ];
  if (lang === "c") lines.push(`printf("t=%d q=%d c=${mut === "charOut" ? "%c" : "%d"} n=%d\\n", t, q, c, n);`);
  else if (lang === "cpp") lines.push('std::cout << "t=" << t << " q=" << q << " c=" << c << " n=" << n << std::endl;');
  else lines.push('System.out.println("t=" + t + " q=" + q + " c=" + c + " n=" + n);');
  const body = lines.map((s) => ind + s).join("\n");
  return lang === "c" ? C_MAIN(body) : lang === "cpp" ? CPP_MAIN(body) : JAVA_MAIN(body);
}

function python(p: P, mut: Mut): string {
  return [
    `x = ${p.x}`,
    `a, b, k, w = ${p.a}, ${p.b}, ${p.k}, ${p.w}`,
    mut === "rounds" ? "t = round(x)" : "t = int(x)",
    mut === "otherDiv" ? "q = int(a / b)" : "q = a // b",
    mut === "charOut" ? "c = chr(ord('a') + k)" : "c = ord('a') + k",
    mut === "keepNarrow" ? "n = w" : "n = w & 0xFF",
    'print(f"t={t} q={q} c={c} n={n}")',
  ].join("\n");
}

function program(lang: Lang, p: P, mut: Mut): string {
  return lang === "python" ? python(p, mut) : cLike(lang, p, mut);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-conversions",
  version: "1",
  nodeIds: ["lang.types.casting"],
  type: "output",
  subconcepts: ["truncation-toward-zero", "narrowing-cast", "char-ascii", "integer-promotion"],
  languages: LANGS,
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 8521);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const frac = [0.2, 0.4, 0.6, 0.7, 0.8][r.int(0, 4)];
    const neg = difficulty !== "easy" && r.chance(0.6);
    const x = Number(((neg ? -1 : 1) * (r.int(2, 9) + frac)).toFixed(1));
    const b = r.int(2, 5);
    let a = -r.int(7, 29);
    if (a % b === 0) a -= 1;
    const k = r.int(1, 20);
    const v = r.int(130, 250);
    const w = v + 256;
    const p: P = { x, a, b, k, w, v };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["t = ", "truncation-toward-zero"], ["q = ", "truncation-toward-zero"], ["'a' + k", "char-ascii"], ["n = ", "narrowing-cast"], ["int c", "integer-promotion"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, p, mm)]));
    return {
      params: p,
      stem: `x = ${x}, a = ${a}, b = ${b}, k = ${k}. t converts x to int, q = a divided by b (integer division), c = 'a' + k, and n narrows ${w} (C/C++ to unsigned char; Python w & 0xFF) or ${v} (Java, to byte). What is printed?`,
      difficulty,
      watchedVars: ["t", "q", "c", "n"],
      code,
      lineTags,
      mutations: [
        { tag: "conversion-rounds", whyWrong: `This output rounds x to the nearest integer. Converting a double to int discards the fraction (toward zero), so ${x} becomes ${Math.trunc(x)}.`, code: mut("rounds") },
        { tag: "conversion-floors", whyWrong: "This output uses the other integer-division rule: C, C++ and Java truncate toward zero, while Python's // rounds down (floor). With a negative operand the two differ by 1.", code: mut("otherDiv") },
        { tag: "char-int-arithmetic", whyWrong: "This output shows a character. 'a' + k is an int arithmetic result (the character code), not a char, unless it is cast back.", code: mut("charOut") },
        { tag: "narrowing-keeps-value", whyWrong: "This output keeps the value unchanged. A narrowing conversion keeps only the low 8 bits: unsigned char wraps mod 256, and Java's byte reads them as a signed value (−128…127).", code: mut("keepNarrow") },
      ],
      explain: (answer) => `int(${x}) truncates toward zero; C/C++/Java a / b truncates toward zero but Python a // b floors; 'a' + k is the code ${97 + k}; narrowing keeps the low 8 bits. Output: ${answer}`,
    };
  },
};
