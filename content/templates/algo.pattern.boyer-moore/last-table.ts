/**
 * Output questions on building the bad-character table: last[c] is the LAST index of c in the pattern, -1 when c
 * does not occur. The program prints last[] for the alphabet a..e and the shift for a mismatch at index j against
 * each of two text characters: max(1, j − last[c]). Wrong options are executed mutations: the first occurrence
 * recorded, the table indexed 1-based, and absent characters given 0 instead of -1.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "firstOcc" | "oneBased" | "absentZero";
type P = { p: string; j: number; c1: string; c2: string };

function program(lang: Lang, v: P, m: Mut): string {
  const absent = m === "absentZero" ? "0" : "-1";
  const off = m === "oneBased" ? " + 1" : "";
  if (lang === "python") {
    return [
      `p, j = "${v.p}", ${v.j}`,
      `last = {c: ${absent} for c in "abcde"}`,
      `for i, ch in ${m === "firstOcc" ? "reversed(list(enumerate(p)))" : "enumerate(p)"}:`,
      `    last[ch] = i${off}`,
      'print(" ".join(str(last[c]) for c in "abcde"), max(1, j - last["' + v.c1 + '"]), max(1, j - last["' + v.c2 + '"]))',
    ].join("\n");
  }
  const java = lang === "java";
  const mx = java ? "Math.max" : "std::max";
  const loop = m === "firstOcc" ? `for (int i = ${v.p.length - 1}; i >= 0; i--)` : `for (int i = 0; i < ${v.p.length}; i++)`;
  const at = java ? "p.charAt(i)" : "p[i]";
  const lines = [
    java ? `String p = "${v.p}";` : `std::string p = "${v.p}";`,
    `int j = ${v.j};`,
    java ? "int[] last = new int[5];" : "int last[5];",
    `for (int c = 0; c < 5; c++) last[c] = ${absent};`,
    `${loop} last[${at} - 'a'] = i${off};`,
    java ? "StringBuilder s = new StringBuilder();" : "std::string s;",
    `for (int c = 0; c < 5; c++) ${java ? "s.append(last[c]).append(' ');" : "s += std::to_string(last[c]) + ' ';"}`,
    java
      ? `System.out.println(s + "" + ${mx}(1, j - last['${v.c1}' - 'a']) + " " + ${mx}(1, j - last['${v.c2}' - 'a']));`
      : `std::cout << s << ${mx}(1, j - last['${v.c1}' - 'a']) << " " << ${mx}(1, j - last['${v.c2}' - 'a']) << std::endl;`,
  ];
  return java ? javaProg(lines) : cppProg(lines, "", "#include <algorithm>\n#include <iostream>\n#include <string>");
}

export const template: Template = {
  id: "tpl-bm-last-table",
  version: "1",
  nodeIds: ["algo.pattern.boyer-moore"],
  type: "compute",
  subconcepts: ["bad-character-rule"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 2113);
    const difficulty = difficultyOf(seed);
    const len = { easy: 4, medium: 5, hard: 6, exam_plus: 7 }[difficulty];
    const p = Array.from({ length: len }, () => r.pick(["a", "b", "c", "d"])).join("");
    if (new Set(p).size === p.length) return null; // a repeated letter makes first ≠ last
    const j = r.int(Math.floor(len / 2), len - 1);
    const c1 = r.pick([...p]), c2 = "e"; // one character from the pattern, one absent
    const v: P = { p, j, c1, c2 };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, v, null);
      lineTags[l] = tagLines(code[l]!, [["last[ch] = i", "bad-character-rule"], ["- 'a'] = i", "bad-character-rule"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, v, m)]));
    return {
      params: v,
      stem: `Pattern "${p}". The bad-character table last[c] holds the last index of c in the pattern (-1 if c is absent). The program prints last[a..e], then the shift max(1, j − last[c]) for a mismatch at j = ${j} against '${c1}' and against '${c2}'. What is printed?`,
      difficulty,
      watchedVars: ["last", "j"],
      code,
      lineTags,
      mutations: [
        { tag: "bm-shift-misread", whyWrong: "This table records the FIRST occurrence of each character. The bad-character rule uses the last one, so the shift never skips a possible match.", code: mut("firstOcc") },
        { tag: "zero-vs-one-indexing", whyWrong: "This table records 1-based positions. Pattern indices start at 0.", code: mut("oneBased") },
        { tag: "bm-absent-zero", whyWrong: "This table gives absent characters 0. A character not in the pattern gets -1, so the pattern can slide completely past it (shift j + 1).", code: mut("absentZero") },
      ],
      explain: (answer) => `Scanning left to right and overwriting keeps each character's last index. Output: ${answer}`,
    };
  },
};
