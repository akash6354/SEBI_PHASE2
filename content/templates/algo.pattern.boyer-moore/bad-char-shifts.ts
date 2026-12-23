/**
 * Output questions on Boyer–Moore with the bad-character rule: compare the pattern right to left; on a mismatch
 * at pattern index j against text character c, shift by max(1, j - last[c]) where last[c] is c's LAST index in
 * the pattern (-1 if absent); after a match shift by 1. The program prints every alignment tried and the matches.
 * Wrong options are executed mutations: the FIRST occurrence used for last[c], the shift computed from the end
 * of the pattern instead of the mismatch position, and always shifting by 1 (naive).
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "firstOcc" | "fromEnd" | "shiftOne";
type P = { t: string; p: string };

function program(lang: Lang, v: P, m: Mut): string {
  const shift = m === "shiftOne" ? "1" : m === "fromEnd" ? "max(1, k - 1 - last(c))" : "max(1, j - last(c))";
  if (lang === "python") {
    return [
      `t, p = "${v.t}", "${v.p}"`,
      "n, k = len(t), len(p)",
      `last = lambda c: p.${m === "firstOcc" ? "find" : "rfind"}(c)`,
      "s, tried, hits = 0, [], []",
      "while s <= n - k:",
      "    tried.append(s)",
      "    j = k - 1",
      "    while j >= 0 and p[j] == t[s + j]:",
      "        j -= 1",
      "    if j < 0:",
      "        hits.append(s)",
      "        s += 1",
      "    else:",
      "        c = t[s + j]",
      `        s += ${shift}`,
      'print("tried=" + ",".join(map(str, tried)), "hits=" + ",".join(map(str, hits)))',
    ].join("\n");
  }
  const java = lang === "java";
  const at = (x: string, i: string) => (java ? `${x}.charAt(${i})` : `${x}[${i}]`);
  const mx = java ? "Math.max" : "std::max";
  const lastExpr = java ? `p.${m === "firstOcc" ? "indexOf" : "lastIndexOf"}(c)` : "pos(p, c)";
  const sh = shift.replace("max(", `${mx}(`).replace(/last\(c\)/g, `(${lastExpr})`);
  const app = (b: string, x: string) => (java ? `${b}.append(${b}.length() > 0 ? "," : "").append(${x});` : `${b} += (${b}.empty() ? "" : ",") + std::to_string(${x});`);
  const lines = [
    java ? `String t = "${v.t}", p = "${v.p}";` : `std::string t = "${v.t}", p = "${v.p}";`,
    `int n = ${v.t.length}, k = ${v.p.length}, s = 0;`,
    java ? "StringBuilder tried = new StringBuilder(), hits = new StringBuilder();" : "std::string tried, hits;",
    "while (s <= n - k) {",
    `    ${app("tried", "s")}`,
    "    int j = k - 1;",
    `    while (j >= 0 && ${at("p", "j")} == ${at("t", "s + j")}) j--;`,
    `    if (j < 0) { ${app("hits", "s")} s += 1; }`,
    `    else { char c = ${at("t", "s + j")}; s += ${sh}; }`,
    "}",
    java ? 'System.out.println("tried=" + tried + " hits=" + hits);' : 'std::cout << "tried=" << tried << " hits=" << hits << std::endl;',
  ];
  const helper = `int pos(const std::string &p, char c) { std::size_t x = p.${m === "firstOcc" ? "find" : "rfind"}(c); return x == std::string::npos ? -1 : static_cast<int>(x); }`;
  return java ? javaProg(lines) : cppProg(lines, helper, "#include <algorithm>\n#include <iostream>\n#include <string>");
}

export const template: Template = {
  id: "tpl-bm-bad-char",
  version: "1",
  nodeIds: ["algo.pattern.boyer-moore"],
  type: "trace",
  subconcepts: ["bad-character-rule", "right-to-left-compare"],
  languages: LANGS3,
  seeds: 400, // the three-distinct-mutants filter keeps about one seed in nine
  generate(seed) {
    const r = prng(seed + 6359);
    const difficulty = difficultyOf(seed);
    const p = r.pick(["abab", "abba", "baab", "aabab", "babb", "abcab", "bacab"]);
    const n = { easy: 9, medium: 10, hard: 12, exam_plus: 13 }[difficulty];
    const at = r.int(0, n - p.length);
    const chars = Array.from({ length: n }, () => r.pick(["a", "b", "b", "c", "d"]));
    for (let i = 0; i < p.length; i++) chars[at + i] = p[i];
    const t = chars.join("");
    const sim = (m: Mut) => {
      const tried: number[] = [], hits: number[] = [];
      const k = p.length;
      for (let s = 0; s <= n - k;) {
        tried.push(s);
        let j = k - 1;
        while (j >= 0 && p[j] === t[s + j]) j--;
        if (j < 0) { hits.push(s); s += 1; continue; }
        const c = t[s + j];
        const last = m === "firstOcc" ? p.indexOf(c) : p.lastIndexOf(c);
        s += m === "shiftOne" ? 1 : m === "fromEnd" ? Math.max(1, k - 1 - last) : Math.max(1, j - last);
      }
      return `${tried.join(",")}|${hits.join(",")}`;
    };
    const truth = sim(null);
    if (new Set((["firstOcc", "fromEnd", "shiftOne"] as Mut[]).map(sim).filter((o) => o !== truth)).size < 3) return null;
    const v: P = { t, p };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, v, null);
      lineTags[l] = tagLines(code[l]!, [["j - last", "bad-character-rule"], ["j - (", "bad-character-rule"], ["j = k - 1", "right-to-left-compare"], ["int j = k - 1", "right-to-left-compare"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, v, m)]));
    return {
      params: v,
      stem: `Boyer–Moore (bad-character rule only) searching "${p}" in "${t}": compare right to left; on a mismatch at pattern index j with text character c, shift by max(1, j - last(c)), where last(c) is the last index of c in the pattern (-1 if absent); after a match shift by 1. The program prints every alignment tried and the matches. What is printed?`,
      difficulty,
      watchedVars: ["s", "j", "c"],
      code,
      lineTags,
      mutations: [
        { tag: "bm-shift-misread", whyWrong: "This trace uses the FIRST occurrence of c in the pattern. The bad-character rule lines up the LAST occurrence, so no possible match is skipped.", code: mut("firstOcc") },
        { tag: "bm-mismatch-position", whyWrong: "This trace computes the shift from the end of the pattern (m - 1) instead of the mismatch position j. The shift must bring c in the pattern under the mismatched text character.", code: mut("fromEnd") },
        { tag: "bm-shift-one", whyWrong: "This trace always shifts by 1, which is the naive search. The bad-character rule can skip several alignments at once.", code: mut("shiftOne") },
      ],
      explain: (answer) => `Each mismatch looks up the text character in the pattern's last-occurrence table and slides that occurrence under it (at least 1). Output: ${answer}`,
    };
  },
};
