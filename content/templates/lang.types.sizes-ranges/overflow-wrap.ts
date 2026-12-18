/**
 * Output questions on fixed-width overflow, using only well-defined behaviour:
 *   C/C++: unsigned int wraps mod 2^32 (s = near-max + k, z = small − m, big = a·b computed in unsigned int
 *          and only then stored in an unsigned long long);
 *   Java:  int wraps (two's complement): s = near Integer.MAX_VALUE + k, z = near MIN_VALUE − m, long big = a·b
 *          computed in int first;
 *   Python: ints are unbounded, so the same Java-style arithmetic never wraps.
 * (Signed overflow in C/C++ is undefined behaviour and is never used.) Wrong options are executed mutations:
 * no wrap (wider arithmetic), saturation at the limits, widening applied before the multiplication, and — for
 * Python — 32-bit wrapping.
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type P = { d: number; k: number; j: number; m: number; a: number; b: number };
type Mut = null | "noWrap" | "saturate" | "wideEarly" | "pyWrapAll" | "pyWrapBig";

function cFamily(lang: "c" | "cpp", p: P, mut: Mut): string {
  const U = "4294967295u";
  let s: string, z: string, big: string;
  if (mut === "noWrap") {
    s = `(long long) u + k`; z = `(long long) w - m`; big = `(unsigned long long) a * b`;
  } else if (mut === "saturate") {
    s = `(u > ${U} - k ? ${U} : u + k)`; z = `(w < m ? 0u : w - m)`; big = `(a > ${U} / b ? ${U} : a * b)`;
  } else {
    s = "u + k"; z = "w - m"; big = mut === "wideEarly" ? "(unsigned long long) a * b" : "a * b";
  }
  const decl = mut === "noWrap"
    ? [`long long s = ${s};`, `long long z = ${z};`]
    : [`unsigned int s = ${s};`, `unsigned int z = ${z};`];
  const body = [
    `unsigned int u = ${U} - ${p.d}u, k = ${p.k}u, w = ${p.j}u, m = ${p.m}u, a = ${p.a}u, b = ${p.b}u;`,
    ...decl,
    `unsigned long long big = ${big};`,
    mut === "noWrap" ? 'printf("s=%lld z=%lld big=%llu\\n", s, z, big);' : 'printf("s=%u z=%u big=%llu\\n", s, z, big);',
  ].map((x) => "    " + x).join("\n");
  return lang === "c" ? C_MAIN(body) : CPP_MAIN(body, "", "#include <cstdio>");
}

function java(p: P, mut: Mut): string {
  const MAX = "Integer.MAX_VALUE", MIN = "Integer.MIN_VALUE";
  let lines: string[];
  if (mut === "noWrap") lines = ["long s = (long) i + k;", "long z = (long) w - m;", "long big = (long) a * b;"];
  else if (mut === "saturate") lines = [`int s = i > ${MAX} - k ? ${MAX} : i + k;`, `int z = w < ${MIN} + m ? ${MIN} : w - m;`, `long big = (long) a * b > ${MAX} ? ${MAX} : a * b;`];
  else lines = ["int s = i + k;", "int z = w - m;", mut === "wideEarly" ? "long big = (long) a * b;" : "long big = a * b;"];
  return JAVA_MAIN([
    `int i = ${MAX} - ${p.d}, k = ${p.k}, w = ${MIN} + ${p.j}, m = ${p.m}, a = ${p.a}, b = ${p.b};`,
    ...lines,
    'System.out.println("s=" + s + " z=" + z + " big=" + big);',
  ].map((x) => "        " + x).join("\n"));
}

function python(p: P, mut: Mut): string {
  const wrap = (e: string) => `((${e} + 2**31) % 2**32) - 2**31`;
  const sat = (e: string) => `max(-2**31, min(2**31 - 1, ${e}))`;
  const S = "i + k", Z = "w - m", B = "a * b";
  const f = mut === "pyWrapAll" ? wrap : mut === "saturate" ? sat : (e: string) => e;
  return [
    `i, k = 2**31 - 1 - ${p.d}, ${p.k}`,
    `w, m = -2**31 + ${p.j}, ${p.m}`,
    `a, b = ${p.a}, ${p.b}`,
    `s = ${f(S)}`,
    `z = ${f(Z)}`,
    `big = ${mut === "pyWrapBig" ? wrap(B) : f(B)}`,
    'print(f"s={s} z={z} big={big}")',
  ].join("\n");
}

function program(lang: Lang, p: P, mut: Mut): string {
  return lang === "python" ? python(p, mut) : lang === "java" ? java(p, mut) : cFamily(lang, p, mut);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-overflow-wrap",
  version: "1",
  nodeIds: ["lang.types.sizes-ranges"],
  type: "output",
  subconcepts: ["int-ranges", "unsigned-wraparound", "java-int-overflow-wraps", "python-bigint"],
  languages: LANGS,
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 7410);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const d = r.int(0, 5);
    const k = d + r.int(1, 9);
    const j = r.int(0, 4);
    const m = j + r.int(1, 9);
    const a = r.int(66, 99) * 1000, b = r.int(66, 99) * 1000;
    const p: P = { d, k, j, m, a, b };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["u + k", "unsigned-wraparound"], ["w - m", "unsigned-wraparound"], ["i + k", "java-int-overflow-wraps"], ["a * b", "int-ranges"], ["2**31", "python-bigint"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, p, mm)]));
    return {
      params: p,
      stem: `C/C++ use unsigned int (u = 4294967295 − ${d}, w = ${j}); Java uses int (i = Integer.MAX_VALUE − ${d}, w = Integer.MIN_VALUE + ${j}); Python does the Java arithmetic with its own ints. s = start + ${k}, z = w − ${m}, big = ${a} × ${b} stored in a 64-bit variable. What is printed?`,
      difficulty,
      watchedVars: ["s", "z", "big"],
      code,
      lineTags,
      mutations: [
        { tag: "integer-overflow", whyWrong: "This output assumes the result simply grows past the limit. Fixed-width types wrap: unsigned int modulo 2^32, Java int around to the opposite end of its range.", code: mut("noWrap") },
        { tag: "unsigned-saturates", whyWrong: "This output clamps at the largest/smallest value. Integer arithmetic does not saturate; it wraps around.", code: mut("saturate") },
        { tag: "widening-too-late", whyWrong: "This output assumes storing into a 64-bit variable makes the multiplication 64-bit. a * b is computed in the 32-bit type first (and wraps); only the wrapped result is widened.", code: mut("wideEarly") },
        { tag: "python-int-wraps", whyWrong: "Python: this output wraps like a 32-bit int. Python integers have unlimited size, so nothing wraps.", code: mut("pyWrapAll") },
        { tag: "python-int-wraps", whyWrong: "Python: this output wraps the product. Python integers have unlimited size, so a * b is exact.", code: mut("pyWrapBig") },
      ],
      explain: (answer) => "unsigned int arithmetic is done modulo 2^32 and Java int arithmetic wraps in two's complement; a * b is computed in 32 bits before it is stored in the 64-bit variable. Python ints never overflow. Output: " + answer,
    };
  },
};
