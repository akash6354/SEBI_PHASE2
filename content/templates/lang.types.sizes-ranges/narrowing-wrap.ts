/**
 * Output questions on narrowing to small types, using only well-defined conversions.
 *   Java: (byte) v keeps the low 8 bits as a signed two's-complement value (-128..127); (short) likewise in 16
 *   bits; (char) gives an unsigned 16-bit code.
 *   C++: conversion to unsigned char / unsigned short is reduction modulo 2^8 / 2^16 (defined for unsigned targets).
 *   Python: int has no fixed width; v & 0xFF and v % 256 give the unsigned low byte, (v + 128) % 256 − 128 the
 *   signed one.
 * The answer comes from execution; wrong options print what each misreading predicts: the value kept unchanged,
 * saturation at the type's maximum, and (Java) the unsigned byte value.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg, literal } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type P = { v: number; w: number };

function program(lang: Lang, p: P): string {
  if (lang === "python") return [`v, w = ${p.v}, ${p.w}`, "print(v & 0xFF, (v + 128) % 256 - 128, w % 65536, v * w)"].join("\n");
  if (lang === "java") return javaProg([`int v = ${p.v}, w = ${p.w};`, 'System.out.println((v & 0xFF) + " " + (byte) v + " " + (int) (char) w + " " + (v * w));']);
  return cppProg([`int v = ${p.v}, w = ${p.w};`, 'std::cout << static_cast<int>(static_cast<unsigned char>(v)) << " " << (static_cast<int>(static_cast<unsigned char>(v + 128)) - 128) << " " << static_cast<unsigned short>(w) << " " << static_cast<long long>(v) * w << std::endl;']);
}

export const template: Template = {
  id: "tpl-narrowing-wrap",
  version: "1",
  nodeIds: ["lang.types.sizes-ranges"],
  type: "output",
  subconcepts: ["int-ranges", "unsigned-wraparound", "python-bigint", "type-sizes"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 7193);
    const difficulty = difficultyOf(seed);
    const v = r.int(129, { easy: 255, medium: 700, hard: 2000, exam_plus: 5000 }[difficulty]);
    const w = r.int(65537, 70000 + (difficulty === "exam_plus" ? 50000 : 0));
    if (v % 256 < 128) return null; // the signed byte must differ from the unsigned one
    const p: P = { v, w };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p);
      lineTags[l] = tagLines(code[l]!, [["0xFF", "unsigned-wraparound"], ["(byte) v", "int-ranges"], ["unsigned char", "type-sizes"], ["% 65536", "python-bigint"], ["(char) w", "type-sizes"]]);
    }
    const u8 = v % 256, s8 = u8 - 256, u16 = w % 65536, prod = v * w;
    const lit = (t: string) => Object.fromEntries(LANGS3.map((l) => [l, literal(l, t)]));
    return {
      params: p,
      stem: `v = ${v}, w = ${w}. The program prints v's low byte as an unsigned value, the same byte read as a signed 8-bit value (Java (byte) v), w reduced to 16 bits (Java (char) w, C++ unsigned short, Python w % 65536), and v * w computed without overflow. What is printed?`,
      difficulty,
      watchedVars: ["v", "w"],
      code,
      lineTags,
      mutations: [
        { tag: "narrowing-keeps-value", whyWrong: `This output keeps ${v} and ${w} unchanged. An 8-bit type holds only 256 values and a 16-bit type 65536; the conversion keeps the low bits.`, code: lit(`${v} ${v} ${w} ${prod}`) },
        { tag: "unsigned-saturates", whyWrong: "This output clamps at the type's maximum (255, 127, 65535). Narrowing conversions wrap around (keep the low bits); they never saturate.", code: lit(`255 127 65535 ${prod}`) },
        { tag: "int-range-confused", whyWrong: `This output reads the signed byte as the unsigned value ${u8}. A signed byte runs from -128 to 127, so ${u8} is stored as ${s8}.`, code: lit(`${u8} ${u8} ${u16} ${prod}`) },
      ],
      explain: (answer) => `${v} mod 256 = ${u8}; as a signed byte that is ${u8} − 256 = ${s8}. ${w} mod 65536 = ${u16}. The product ${prod} fits in a 64-bit (or Python) integer. Output: ${answer}`,
    };
  },
};
