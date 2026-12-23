/**
 * Output questions on where a cast sits relative to a division. With int a, b: (double) (a / b) divides first in
 * integers and converts the truncated quotient; (double) a / b converts first, so the division is in floating
 * point; (int) (x * k) truncates toward zero after multiplying. Python: float(a // b) vs a / b, int(x * k).
 * Values are chosen so every double prints exactly with one decimal (formatted %.1f / f"{:.1f}").
 * Wrong options are executed mutations: the cast applied after the division in both, conversion rounding to
 * nearest, and conversion flooring a negative value.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "castAfter" | "rounds" | "floors";
type P = { a: number; b: number; x: number; k: number };

function program(lang: Lang, p: P, m: Mut): string {
  if (lang === "python") {
    const second = m === "castAfter" ? "float(a // b)" : "a / b";
    const third = m === "rounds" ? "round(x * k)" : m === "floors" ? "math.floor(x * k)" : "int(x * k)";
    return ["import math", `a, b, x, k = ${p.a}, ${p.b}, ${p.x}, ${p.k}`, `print(f"{float(a // b):.1f} {${second}:.1f} {${third}}")`].join("\n");
  }
  const java = lang === "java";
  const second = m === "castAfter" ? "(double) (a / b)" : "(double) a / b";
  const third = m === "rounds" ? `(${java ? "int) Math.round" : "int) std::lround"}(x * k)` : m === "floors" ? `(int) ${java ? "Math" : "std"}.floor(x * k)`.replace("std.floor", "std::floor") : "(int) (x * k)";
  const lines = [
    `int a = ${p.a}, b = ${p.b};`,
    `double x = ${p.x};`,
    `int k = ${p.k};`,
    java
      ? `System.out.println(String.format("%.1f %.1f ", (double) (a / b), ${second}) + ${third});`
      : `std::printf("%.1f %.1f %d\\n", (double) (a / b), ${second}, ${third});`,
  ];
  return java ? javaProg(lines) : cppProg(lines, "", "#include <cmath>\n#include <cstdio>\n#include <iostream>");
}

export const template: Template = {
  id: "tpl-cast-placement",
  version: "1",
  nodeIds: ["lang.types.casting"],
  type: "output",
  subconcepts: ["usual-arithmetic-conversion", "truncation-toward-zero", "narrowing-cast"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 4421);
    const difficulty = difficultyOf(seed);
    const b = r.pick([2, 4, 5]); // a / b as a double has at most 2 decimals; keep it at one: b in {2, 5}... use 2/4/5 with a chosen below
    const a = r.int(5, 60);
    if (a % b === 0) return null;
    if (((a / b) * 10) % 1 !== 0) return null; // exactly one decimal when printed with %.1f
    const x = (r.int(11, 49) / 10) * (difficulty === "easy" ? 1 : -1); // a negative x makes truncation ≠ floor
    const k = r.int(2, 5);
    if (Math.abs(((x * k * 10) % 10)) < 1e-9) return null; // x * k must not be a whole number
    if (Math.abs(Math.abs(x * k) % 1 - 0.5) < 1e-9) return null; // avoid .5 ties for the rounding mutant
    const p: P = { a, b, x, k };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["(double) a / b", "usual-arithmetic-conversion"], ["a / b", "usual-arithmetic-conversion"], ["(int) (x * k)", "truncation-toward-zero"], ["int(x * k)", "truncation-toward-zero"], ["(double) (a / b)", "narrowing-cast"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `int a = ${a}, b = ${b}; double x = ${x}; int k = ${k}. The program prints (double)(a / b) and (double) a / b with one decimal (Python: float(a // b) and a / b), then (int)(x * k) (Python: int(x * k)). What is printed?`,
      difficulty,
      watchedVars: ["a", "b", "x"],
      code,
      lineTags,
      mutations: [
        { tag: "cast-after-division", whyWrong: "This output divides in integers in the second case too. (double) a / b converts a FIRST, so the division happens in floating point and keeps the fraction.", code: mut("castAfter") },
        { tag: "conversion-rounds", whyWrong: "This output rounds x * k to the nearest integer. Converting a double to int truncates toward zero.", code: mut("rounds") },
        { tag: "conversion-floors", whyWrong: "This output floors x * k. For a negative value, truncation toward zero gives a LARGER result than floor (e.g. -3.6 → -3, not -4).", code: mut("floors") },
      ],
      explain: (answer) => `${a} / ${b} in integers is ${Math.trunc(a / b)}; converting a first gives ${a / b}. ${x} × ${k} = ${(x * k).toFixed(2)}, truncated toward zero to ${Math.trunc(x * k)}. Output: ${answer}`,
    };
  },
};
