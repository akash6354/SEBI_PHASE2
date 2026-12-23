/**
 * Output questions on the built-in substring search: a = first occurrence of p, b = the next occurrence
 * searching from a + 1, c = search for an absent q. Java indexOf and Python find return -1 for "absent";
 * C++ find returns std::string::npos, which the program maps to -1 explicitly before printing.
 * Wrong options are executed mutations: the start argument dropped, 1-based positions, an absent search
 * read as 0, and the last occurrence used instead of the first.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "startIgnored" | "oneBased" | "absentZero" | "firstLast";
type P = { s: string; p: string; q: string };

function program(lang: Lang, x: P, m: Mut): string {
  const add = m === "oneBased" ? " + 1" : "";
  if (lang === "python") {
    return [
      `s, p, q = "${x.s}", "${x.p}", "${x.q}"`,
      `a = s.${m === "firstLast" ? "rfind" : "find"}(p)`,
      `b = s.find(p${m === "startIgnored" ? "" : ", a + 1"})`,
      `c = ${m === "absentZero" ? "max(s.find(q), 0)" : "s.find(q)"}`,
      `print(a${add}, b${add}, c)`,
    ].join("\n");
  }
  if (lang === "java") {
    return javaProg([
      `String s = "${x.s}", p = "${x.p}", q = "${x.q}";`,
      `int a = s.${m === "firstLast" ? "lastIndexOf" : "indexOf"}(p);`,
      `int b = s.indexOf(p${m === "startIgnored" ? "" : ", a + 1"});`,
      `int c = ${m === "absentZero" ? "Math.max(s.indexOf(q), 0)" : "s.indexOf(q)"};`,
      `System.out.println((a${add}) + " " + (b${add}) + " " + c);`,
    ]);
  }
  return cppProg([
    `std::string s = "${x.s}", p = "${x.p}", q = "${x.q}";`,
    `long a = asLong(s.${m === "firstLast" ? "rfind" : "find"}(p));`,
    `long b = asLong(s.find(p${m === "startIgnored" ? "" : ", a + 1"}));`,
    `long c = asLong(s.find(q));`,
    `std::cout << a${add} << " " << b${add} << " " << c << std::endl;`,
  ], `long asLong(std::size_t pos) { return pos == std::string::npos ? ${m === "absentZero" ? "0" : "-1"} : static_cast<long>(pos); }`, "#include <iostream>\n#include <string>");
}

function occurrences(s: string, p: string): number[] {
  const out: number[] = [];
  for (let i = s.indexOf(p); i >= 0; i = s.indexOf(p, i + 1)) out.push(i);
  return out;
}

export const template: Template = {
  id: "tpl-find-from",
  version: "1",
  nodeIds: ["str.search.techniques"],
  type: "output",
  subconcepts: ["builtin-find-indexof", "find-returns-minus-one"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 6029);
    const difficulty = difficultyOf(seed);
    const alpha = difficulty === "easy" ? "abc" : "ab";
    const len = { easy: 8, medium: 9, hard: 10, exam_plus: 11 }[difficulty];
    const s = Array.from({ length: len }, () => r.pick([...alpha])).join("");
    const plen = difficulty === "exam_plus" ? 3 : 2;
    const start = r.int(0, len - plen);
    const p = s.slice(start, start + plen);
    if (occurrences(s, p).length < 2) return null;
    let q = "";
    for (let t = 0; t < 20 && (!q || s.includes(q)); t++) q = Array.from({ length: 3 }, () => r.pick([..."abc"])).join("");
    if (s.includes(q)) return null;
    const x: P = { s, p, q };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, x, null);
      lineTags[l] = tagLines(code[l]!, [["a + 1", "builtin-find-indexof"], ["(q)", "find-returns-minus-one"], ["npos", "find-returns-minus-one"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, x, m)]));
    return {
      params: x,
      stem: `s = "${s}". a is the first index of "${p}", b is the next index of "${p}" searching from a + 1, and c is the index of "${q}" (-1 when absent). What is printed?`,
      difficulty,
      watchedVars: ["a", "b", "c"],
      code,
      lineTags,
      mutations: [
        { tag: "find-start-ignored", whyWrong: "This output ignores the start argument, so the second search finds the first match again. Searching from a + 1 skips it.", code: mut("startIgnored") },
        { tag: "find-index-miscount", whyWrong: "This output counts positions from 1. find/indexOf return 0-based indices.", code: mut("oneBased") },
        { tag: "find-returns-zero-absent", whyWrong: `This output reports 0 for the absent "${q}". 0 is a real position; absent is -1 (npos in C++).`, code: mut("absentZero") },
        { tag: "first-last-confused", whyWrong: "This output takes a from the LAST occurrence (rfind/lastIndexOf). find/indexOf return the first.", code: mut("firstLast") },
      ],
      explain: (answer) => `Occurrences of "${p}" in "${s}" start at ${occurrences(s, p).join(", ")}. find returns the first index at or after the start argument; an absent pattern gives -1 (C++: npos, mapped to -1 here). Output: ${answer}`,
    };
  },
};
