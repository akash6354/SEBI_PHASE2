/**
 * Output questions on computing hash values: the division method h(k) = k mod m for integer keys, made safe for
 * negative keys with ((k % m) + m) % m (in C, C++ and Java the remainder takes the sign of the dividend; Python's
 * % is already non-negative), and a polynomial string hash h = (h * 31 + code) % m over two anagrams.
 * Wrong options are executed mutations: the raw remainder used for a negative key, the quotient instead of the
 * remainder, and a string hash that just sums character codes (so anagrams collide).
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type P = { ints: number[]; words: string[]; m: number };
type Mut = null | "negRaw" | "quotient" | "sumHash";

function cFamily(lang: "c" | "cpp", p: P, mut: Mut): string {
  const ib = mut === "negRaw" ? "k % M" : mut === "quotient" ? "k / M" : "((k % M) + M) % M";
  const step = mut === "sumHash" ? "h = (h + (unsigned char)s[j]) % M;" : "h = (h * 31 + (unsigned char)s[j]) % M;";
  const pi = lang === "c" ? 'printf("%d -> %d\\n", k, b);' : 'std::cout << k << " -> " << b << std::endl;';
  const ps = lang === "c" ? 'printf("%s -> %d\\n", s, h);' : 'std::cout << s << " -> " << h << std::endl;';
  return [
    lang === "c" ? "#include <stdio.h>" : "#include <iostream>",
    `#define M ${p.m}`,
    lang === "c" ? "int main(void) {" : "int main() {",
    `    int keys[] = {${p.ints.join(", ")}};`,
    `    const char *words[] = {${p.words.map((w) => `"${w}"`).join(", ")}};`,
    `    for (int i = 0; i < ${p.ints.length}; i++) {`,
    "        int k = keys[i];",
    `        int b = ${ib};`,
    "        " + pi,
    "    }",
    `    for (int i = 0; i < ${p.words.length}; i++) {`,
    "        const char *s = words[i];",
    "        int h = 0;",
    `        for (int j = 0; s[j] != '\\0'; j++) ${step}`,
    "        " + ps,
    "    }",
    "    return 0;",
    "}",
  ].join("\n");
}

function java(p: P, mut: Mut): string {
  const ib = mut === "negRaw" ? "k % M" : mut === "quotient" ? "k / M" : "((k % M) + M) % M";
  const step = mut === "sumHash" ? "h = (h + s.charAt(j)) % M;" : "h = (h * 31 + s.charAt(j)) % M;";
  return [
    "public class Main {",
    `    static final int M = ${p.m};`,
    "    public static void main(String[] args) {",
    `        int[] keys = {${p.ints.join(", ")}};`,
    `        String[] words = {${p.words.map((w) => `"${w}"`).join(", ")}};`,
    "        for (int k : keys) {",
    `            int b = ${ib};`,
    '            System.out.println(k + " -> " + b);',
    "        }",
    "        for (String s : words) {",
    "            int h = 0;",
    `            for (int j = 0; j < s.length(); j++) ${step}`,
    '            System.out.println(s + " -> " + h);',
    "        }",
    "    }",
    "}",
  ].join("\n");
}

function python(p: P, mut: Mut): string {
  // Python's % never returns a negative for positive M, so ((k % M) + M) % M equals k % M here; the
  // negative-remainder misconception is modelled by the C-style truncated remainder.
  const ib = mut === "negRaw" ? "k % M if k >= 0 else -((-k) % M)" : mut === "quotient" ? "int(k / M)" : "((k % M) + M) % M";
  const step = mut === "sumHash" ? "h = (h + ord(c)) % M" : "h = (h * 31 + ord(c)) % M";
  return [
    `M = ${p.m}`,
    `keys = [${p.ints.join(", ")}]`,
    `words = [${p.words.map((w) => `"${w}"`).join(", ")}]`,
    "for k in keys:",
    `    b = ${ib}`,
    '    print(f"{k} -> {b}")',
    "for s in words:",
    "    h = 0",
    "    for c in s:",
    `        ${step}`,
    '    print(f"{s} -> {h}")',
  ].join("\n");
}

function program(lang: Lang, p: P, mut: Mut): string {
  return lang === "python" ? python(p, mut) : lang === "java" ? java(p, mut) : cFamily(lang, p, mut);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];
const LETTERS = "abcdefghijklmnopqrstuvwxyz";

export const template: Template = {
  id: "tpl-hash-values",
  version: "1",
  nodeIds: ["ds.hash.functions"],
  type: "output",
  subconcepts: ["division-method", "hash-collision", "string-hashing"],
  languages: LANGS,
  seeds: 100,
  generate(seed) {
    const r = prng(seed + 1919);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const m = r.pick([7, 10, 11, 13]);
    const pos = r.int(m + 3, 90);
    const neg = -r.int(m + 1, 60);
    if (neg % m === 0) return null; // the negative key must have a non-zero remainder
    const ints = r.shuffle([pos, neg, r.int(1, m - 1) + m * r.int(2, 6)]);
    const len = difficulty === "easy" ? 2 : 3;
    const chars = r.shuffle(LETTERS.split("")).slice(0, len);
    const w1 = chars.join(""), w2 = [...chars].reverse().join("");
    const p: P = { ints, words: [w1, w2], m };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["((k % M) + M) % M", "division-method"], ["h * 31", "string-hashing"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, p, mm)]));
    return {
      params: p,
      stem: `With m = ${m}, integer keys ${ints.join(", ")} are hashed with ((k % m) + m) % m, and the strings "${w1}" and "${w2}" with the polynomial hash h = (h × 31 + character code) % m. What is printed?`,
      difficulty,
      watchedVars: ["b", "h"],
      code,
      lineTags,
      mutations: [
        { tag: "hash-negative-key", whyWrong: `This output uses the raw remainder for ${neg}, which is negative in C, C++ and Java and cannot be a bucket index. Adding m and taking the remainder again maps it into 0..${m - 1}.`, code: mut("negRaw") },
        { tag: "hash-mod-wrong", whyWrong: "This output takes the quotient k / m instead of the remainder k mod m.", code: mut("quotient") },
        { tag: "string-hash-order-ignored", whyWrong: `This output just adds the character codes, so the anagrams "${w1}" and "${w2}" always collide. The polynomial hash multiplies by 31 at each step, so character order matters.`, code: mut("sumHash") },
      ],
      explain: (answer) => `For each integer, take k mod ${m} and shift a negative remainder up by ${m}. For each string, start at 0 and repeat h = (h × 31 + code) mod ${m} for every character, left to right. Output:\n${answer}`,
    };
  },
};
