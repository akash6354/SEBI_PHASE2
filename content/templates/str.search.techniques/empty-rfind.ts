/**
 * Output questions on the edge cases of built-in search: the empty pattern is found at the start position
 * (find("") = 0, find("", k) = k), a search starting after the last match fails (-1), and rfind/lastIndexOf
 * returns the START index of the last match. C++ maps npos to -1 before printing.
 * Wrong options are executed mutations: the empty pattern treated as "not found", the start argument
 * ignored, rfind reporting the end of the match, and rfind replaced by find.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "emptyFails" | "startIgnored" | "rfindEnd" | "rfindFirst";
type P = { s: string; p: string; k: number; t: number };

function program(lang: Lang, x: P, m: Mut): string {
  const L = x.p.length;
  if (lang === "python") {
    return [
      `s, p = "${x.s}", "${x.p}"`,
      `e1 = ${m === "emptyFails" ? "-1" : 's.find("")'}`,
      `e2 = ${m === "emptyFails" ? "-1" : `s.find("", ${x.k})`}`,
      `late = s.find(p${m === "startIgnored" ? "" : `, ${x.t}`})`,
      `last = s.${m === "rfindFirst" ? "find" : "rfind"}(p)${m === "rfindEnd" ? ` + ${L - 1}` : ""}`,
      "print(e1, e2, late, last)",
    ].join("\n");
  }
  if (lang === "java") {
    return javaProg([
      `String s = "${x.s}", p = "${x.p}";`,
      `int e1 = ${m === "emptyFails" ? "-1" : 's.indexOf("")'};`,
      `int e2 = ${m === "emptyFails" ? "-1" : `s.indexOf("", ${x.k})`};`,
      `int late = s.indexOf(p${m === "startIgnored" ? "" : `, ${x.t}`});`,
      `int last = s.${m === "rfindFirst" ? "indexOf" : "lastIndexOf"}(p)${m === "rfindEnd" ? ` + ${L - 1}` : ""};`,
      'System.out.println(e1 + " " + e2 + " " + late + " " + last);',
    ]);
  }
  return cppProg([
    `std::string s = "${x.s}", p = "${x.p}";`,
    `long e1 = ${m === "emptyFails" ? "-1" : 'asLong(s.find(""))'};`,
    `long e2 = ${m === "emptyFails" ? "-1" : `asLong(s.find("", ${x.k}))`};`,
    `long late = asLong(s.find(p${m === "startIgnored" ? "" : `, ${x.t}`}));`,
    `long last = asLong(s.${m === "rfindFirst" ? "find" : "rfind"}(p))${m === "rfindEnd" ? ` + ${L - 1}` : ""};`,
    'std::cout << e1 << " " << e2 << " " << late << " " << last << std::endl;',
  ], "long asLong(std::size_t pos) { return pos == std::string::npos ? -1 : static_cast<long>(pos); }", "#include <iostream>\n#include <string>");
}

export const template: Template = {
  id: "tpl-find-empty-rfind",
  version: "1",
  nodeIds: ["str.search.techniques"],
  type: "output",
  subconcepts: ["builtin-find-indexof", "find-returns-minus-one"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 9157);
    const difficulty = difficultyOf(seed);
    const len = { easy: 7, medium: 8, hard: 9, exam_plus: 10 }[difficulty];
    const s = Array.from({ length: len }, () => r.pick([..."xyz"])).join("");
    const L = difficulty === "easy" ? 1 : 2;
    const at = r.int(0, len - L);
    const p = s.slice(at, at + L);
    const first = s.indexOf(p), last = s.lastIndexOf(p);
    if (first === last) return null; // need two occurrences so first ≠ last
    const t = last + 1; // starting after the last match: the search fails
    if (t > len) return null;
    const k = r.int(1, len - 1);
    const x: P = { s, p, k, t };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, x, null);
      lineTags[l] = tagLines(code[l]!, [['("")', "builtin-find-indexof"], [`, ${t})`, "find-returns-minus-one"], ["rfind", "builtin-find-indexof"], ["lastIndexOf", "builtin-find-indexof"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, x, m)]));
    return {
      params: x,
      stem: `s = "${s}", p = "${p}". The program searches s for the empty string (from 0 and from ${k}), for p starting at index ${t}, and for the last occurrence of p. What is printed?`,
      difficulty,
      watchedVars: ["e1", "e2", "late", "last"],
      code,
      lineTags,
      mutations: [
        { tag: "find-empty-pattern", whyWrong: `This output treats the empty string as not found. The empty pattern matches at the start position: 0, and ${k} when searching from ${k}.`, code: mut("emptyFails") },
        { tag: "find-start-ignored", whyWrong: `This output searches for "${p}" from 0. Starting at ${t} is past its last occurrence, so the search fails with -1.`, code: mut("startIgnored") },
        { tag: "rfind-end-index", whyWrong: "This output reports where the last match ENDS. rfind/lastIndexOf return the index where it starts.", code: mut("rfindEnd") },
        { tag: "first-last-confused", whyWrong: "This output uses the first occurrence. rfind/lastIndexOf find the last one.", code: mut("rfindFirst") },
      ],
      explain: (answer) => `"${p}" occurs in "${s}" first at ${first} and last at ${last}. The empty string is found at the start position. A search from ${t} finds nothing (-1). Output: ${answer}`,
    };
  },
};
