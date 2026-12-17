/**
 * Output questions on substring extraction in each language's own idiom: Java s.substring(b, e) (end exclusive),
 * C++ s.substr(pos, len), Python s[b:e], C printf("%.*s", len, s + pos). Every variant takes characters b..e-1.
 * Wrong options are the same programs with the classic misreadings applied to the range (end inclusive, end read
 * as a length, one-based start, start one too early), each executed.
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Range = [number, number]; // [b, e): characters b..e-1
type Mut = null | "endIncl" | "lenAsEnd" | "oneBased" | "startEarly";

const WORDS = ["PARTITION", "ALGORITHMS", "STRUCTURED", "COMPLEXITY", "BLACKSMITH", "DOCUMENTARY", "MULTIPLEXOR", "FLAMINGOS", "CHIMPANZEE", "PLAYGROUNDS", "NEIGHBORS", "WAVELENGTHS", "DUPLICATES", "SCRAMBLED"];

function shift(rg: Range, n: number, mut: Mut): Range {
  const [b, e] = rg;
  if (mut === "endIncl") return [b, e + 1];
  if (mut === "lenAsEnd") return [b, Math.min(b + e, n)];
  if (mut === "oneBased") return [b + 1, e + 1];
  if (mut === "startEarly") return [b - 1, e];
  return rg;
}

function program(lang: Lang, s: string, rgs: Range[], mut: Mut): string {
  const rs = rgs.map((rg) => shift(rg, s.length, mut));
  const names = ["x", "y"].slice(0, rs.length);
  if (lang === "python") {
    return [`s = "${s}"`, ...rs.map(([b, e], i) => `${names[i]} = s[${b}:${e}]`), `print(${names.join(' + "|" + ')})`].join("\n");
  }
  if (lang === "java") {
    const ind = "        ";
    return JAVA_MAIN([`${ind}String s = "${s}";`, ...rs.map(([b, e], i) => `${ind}String ${names[i]} = s.substring(${b}, ${e});`), `${ind}System.out.println(${names.join(' + "|" + ')});`].join("\n"));
  }
  if (lang === "cpp") {
    return CPP_MAIN([`    std::string s = "${s}";`, ...rs.map(([b, e], i) => `    std::string ${names[i]} = s.substr(${b}, ${e - b});`), `    std::cout << ${names.join(' << "|" << ')} << std::endl;`].join("\n")).replace("#include <iostream>", "#include <iostream>\n#include <string>");
  }
  const fmt = rs.map(() => "%.*s").join("|");
  const args = rs.map(([b, e]) => `${e - b}, s + ${b}`).join(", ");
  return C_MAIN([`    const char *s = "${s}";`, `    printf("${fmt}\\n", ${args});`].join("\n"));
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-substring-extract",
  version: "1",
  nodeIds: ["str.index.substrings"],
  type: "output",
  subconcepts: ["java-substring-begin-end", "cpp-substr-pos-len", "python-slice-bounds"],
  languages: LANGS,
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 5150);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const s = WORDS[r.int(0, WORDS.length - 1)];
    const n = s.length;
    const count = difficulty === "easy" ? 1 : 2;
    const rgs: Range[] = [];
    for (let t = 0; t < count; t++) {
      const b = r.int(1, n - 4);
      const e = r.int(b + 2, Math.min(b + (difficulty === "exam_plus" ? 6 : 4), n - 1));
      rgs.push([b, e]);
    }
    if (rgs.length === 2 && rgs[0][0] === rgs[1][0] && rgs[0][1] === rgs[1][1]) return null;
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, s, rgs, null);
      lineTags[l] = tagLines(code[l]!, [["substring(", "java-substring-begin-end"], ["substr(", "cpp-substr-pos-len"], ["= s[", "python-slice-bounds"], ["%.*s", "cpp-substr-pos-len"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, s, rgs, mm)]));
    return {
      params: { s, rgs },
      stem: `s = "${s}" (index 0 is '${s[0]}'). Each variant extracts substrings using its own language's rules. What is printed?`,
      difficulty,
      watchedVars: ["s"],
      code,
      lineTags,
      mutations: [
        { tag: "substring-end-inclusive", whyWrong: "This output includes the character at the end index. Java substring(b, e) and Python s[b:e] stop before index e.", code: mut("endIncl") },
        { tag: "substr-len-as-end", whyWrong: "This output mixes up the end index and the length: C++ substr's second argument is a length, while Java substring's second argument is an end index.", code: mut("lenAsEnd") },
        { tag: "off-by-one-bound", whyWrong: "This output counts positions from 1. Indexing starts at 0 in all four languages.", code: mut("oneBased") },
        { tag: "off-by-one-bound", whyWrong: "This output starts one character too early.", code: mut("startEarly") },
      ],
      explain: (answer) => `Each extraction takes characters at indices b … e−1 (Java substring(b, e), Python s[b:e], C++ substr(b, e − b), C %.*s with length e − b from s + b). Output: ${answer}`,
    };
  },
};
