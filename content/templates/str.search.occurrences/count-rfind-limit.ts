/**
 * Output questions on the library's non-overlapping count and on last-occurrence search with a limit.
 * Python: s.count(p) and s.rfind(p, 0, k) (the match must lie inside s[0:k]); Java: a non-overlapping indexOf
 * loop and s.lastIndexOf(p, k) (the match must START at or before k); C++: a non-overlapping find loop and
 * s.rfind(p, k) (start at or before k), npos mapped to -1. The program prints the count, the last occurrence,
 * and the last occurrence within the limit. Wrong options are executed mutations: overlapping matches counted,
 * the limit ignored, and the end of the match reported instead of its start.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "overlap" | "noLimit" | "endIndex";
type P = { s: string; p: string; k: number };

function program(lang: Lang, v: P, m: Mut): string {
  const L = v.p.length;
  const end = m === "endIndex" ? ` + ${L - 1}` : "";
  if (lang === "python") {
    const count = m === "overlap" ? "sum(1 for i in range(len(s)) if s.startswith(p, i))" : "s.count(p)";
    const lim = m === "noLimit" ? "s.rfind(p)" : `s.rfind(p, 0, ${v.k})`;
    return [`s, p = "${v.s}", "${v.p}"`, `c = ${count}`, "last = s.rfind(p)", `lim = ${lim}`, `print(c, last${end} if last >= 0 else -1, lim${end} if lim >= 0 else -1)`].join("\n");
  }
  const java = lang === "java";
  const step = m === "overlap" ? "1" : `${L}`;
  const lines = java
    ? [
      `String s = "${v.s}", p = "${v.p}";`,
      "int c = 0;",
      `for (int i = s.indexOf(p); i >= 0; i = s.indexOf(p, i + ${step})) c++;`,
      "int last = s.lastIndexOf(p);",
      `int lim = ${m === "noLimit" ? "s.lastIndexOf(p)" : `s.lastIndexOf(p, ${v.k})`};`,
      `System.out.println(c + " " + (last >= 0 ? last${end} : -1) + " " + (lim >= 0 ? lim${end} : -1));`,
    ]
    : [
      `std::string s = "${v.s}", p = "${v.p}";`,
      "int c = 0;",
      `for (std::size_t i = s.find(p); i != std::string::npos; i = s.find(p, i + ${step})) c++;`,
      "long last = asLong(s.rfind(p));",
      `long lim = asLong(${m === "noLimit" ? "s.rfind(p)" : `s.rfind(p, ${v.k})`});`,
      `std::cout << c << " " << (last >= 0 ? last${end} : -1) << " " << (lim >= 0 ? lim${end} : -1) << std::endl;`,
    ];
  return java ? javaProg(lines) : cppProg(lines, "long asLong(std::size_t x) { return x == std::string::npos ? -1 : static_cast<long>(x); }", "#include <iostream>\n#include <string>");
}

export const template: Template = {
  id: "tpl-count-rfind-limit",
  version: "1",
  nodeIds: ["str.search.occurrences"],
  type: "output",
  subconcepts: ["count-method-non-overlapping", "rfind-lastindexof", "overlapping-count"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 9433);
    const difficulty = difficultyOf(seed);
    const p = r.pick(["aa", "aba", "bab"]);
    const n = { easy: 8, medium: 9, hard: 10, exam_plus: 12 }[difficulty];
    const s = Array.from({ length: n }, () => r.pick(["a", "b"])).join("");
    const starts: number[] = [];
    for (let i = 0; i + p.length <= n; i++) if (s.startsWith(p, i)) starts.push(i);
    if (starts.length < 3) return null;
    const k = starts[starts.length - 2] + r.int(0, 1); // a limit that excludes the last match
    if (k >= starts[starts.length - 1]) return null;
    const v: P = { s, p, k };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, v, null);
      lineTags[l] = tagLines(code[l]!, [["s.count(p)", "count-method-non-overlapping"], [`i + ${p.length}`, "count-method-non-overlapping"], ["rfind", "rfind-lastindexof"], ["lastIndexOf", "rfind-lastindexof"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, v, m)]));
    return {
      params: v,
      stem: `s = "${s}", p = "${p}". The program prints the non-overlapping count of p, the start of its last occurrence, and the last occurrence within the limit ${k} (Python: s.rfind(p, 0, ${k}); Java: s.lastIndexOf(p, ${k}); C++: s.rfind(p, ${k}); -1 if none). What is printed?`,
      difficulty,
      watchedVars: ["c", "last", "lim"],
      code,
      lineTags,
      mutations: [
        { tag: "count-overlap-assumed", whyWrong: "This count includes overlapping matches. str.count (and a search that resumes after each match) counts non-overlapping occurrences.", code: mut("overlap") },
        { tag: "rfind-limit-ignored", whyWrong: `This output ignores the limit ${k}, so it returns the last occurrence of all.`, code: mut("noLimit") },
        { tag: "rfind-end-index", whyWrong: "This output reports where the match ENDS. rfind/lastIndexOf return the index where it starts.", code: mut("endIndex") },
      ],
      explain: (answer, lang) => `${lang === "python" ? `s.rfind(p, 0, ${k}) searches only inside s[0:${k}], so the match must end by index ${k}.` : `The limit ${k} means the match must START at or before index ${k}.`} Matches of "${p}" start at ${starts.join(", ")}. Output: ${answer}`,
    };
  },
};
