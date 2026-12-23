/**
 * Output questions on KMP matching with a precomputed LPS array: the text index never moves back; on a mismatch
 * j falls back to lps[j − 1] (repeatedly, while), and after a full match j = lps[m − 1] so overlapping matches
 * are found. The program prints the match positions and the number of character comparisons.
 * Wrong options are executed mutations: j reset to 0 after a match (overlaps missed), only one comparison counted
 * per text character, and j reset to 0 on every mismatch.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "matchReset" | "cmpOnce" | "mismatchReset";
type P = { t: string; p: string; lps: number[] };

function program(lang: Lang, v: P, m: Mut): string {
  const loop = "while";
  const fallCmp = m === "cmpOnce" ? "" : "cmp += 1";
  const fall = m === "mismatchReset" ? "0" : "lps[j - 1]";
  const after = m === "matchReset" ? "0" : "lps[j - 1]";
  if (lang === "python") {
    return [
      `t, p, lps = "${v.t}", "${v.p}", [${v.lps.join(", ")}]`,
      "j, cmp, hits = 0, 0, []",
      "for i in range(len(t)):",
      `    ${loop} j > 0 and t[i] != p[j]:`,
      ...(fallCmp ? [`        ${fallCmp}`] : []),
      `        j = ${fall}`,
      "    cmp += 1",
      "    if t[i] == p[j]:",
      "        j += 1",
      "    if j == len(p):",
      "        hits.append(i - j + 1)",
      `        j = ${after}`,
      'print("hits=" + ",".join(map(str, hits)), "cmp=" + str(cmp))',
    ].join("\n");
  }
  const java = lang === "java";
  const at = (s: string, i: string) => (java ? `${s}.charAt(${i})` : `${s}[${i}]`);
  const n = v.t.length, k = v.p.length;
  const lines = [
    java ? `String t = "${v.t}", p = "${v.p}";` : `std::string t = "${v.t}", p = "${v.p}";`,
    java ? `int[] lps = {${v.lps.join(", ")}};` : `int lps[] = {${v.lps.join(", ")}};`,
    "int j = 0, cmp = 0;",
    java ? "StringBuilder hits = new StringBuilder();" : "std::string hits;",
    `for (int i = 0; i < ${n}; i++) {`,
    `    ${loop} (j > 0 && ${at("t", "i")} != ${at("p", "j")}) { ${fallCmp ? "cmp++; " : ""}j = ${fall}; }`,
    "    cmp++;",
    `    if (${at("t", "i")} == ${at("p", "j")}) j++;`,
    `    if (j == ${k}) { ${java ? 'hits.append(hits.length() > 0 ? "," : "").append(i - j + 1);' : 'hits += (hits.empty() ? "" : ",") + std::to_string(i - j + 1);'} j = ${after}; }`,
    "}",
    java ? 'System.out.println("hits=" + hits + " cmp=" + cmp);' : 'std::cout << "hits=" << hits << " cmp=" << cmp << std::endl;',
  ];
  return java ? javaProg(lines) : cppProg(lines, "", "#include <iostream>\n#include <string>");
}

function lpsOf(p: string): number[] {
  const l = [0];
  for (let i = 1, len = 0; i < p.length;) {
    if (p[i] === p[len]) l[i++] = ++len;
    else if (len) len = l[len - 1];
    else l[i++] = 0;
  }
  return l;
}

export const template: Template = {
  id: "tpl-kmp-search",
  version: "1",
  nodeIds: ["algo.pattern.kmp"],
  type: "output",
  subconcepts: ["kmp-fallback", "kmp-match-positions", "lps-definition"],
  languages: LANGS3,
  seeds: 280, // the three-distinct-mutants filter keeps about one seed in six
  generate(seed) {
    const r = prng(seed + 7883);
    const difficulty = difficultyOf(seed);
    const p = r.pick(["aba", "abab", "aaba", "abaab", "aabaab", "abaaba"]);
    const n = { easy: 8, medium: 10, hard: 12, exam_plus: 14 }[difficulty];
    const alpha = p.includes("c") ? ["a", "b", "c"] : ["a", "b"];
    const chars = Array.from({ length: n }, () => r.pick(alpha));
    const at = r.int(0, n - p.length);
    for (let i = 0; i < p.length; i++) chars[at + i] = p[i];
    const t = chars.join("");
    const lps = lpsOf(p);
    const sim = (m: Mut) => {
      let j = 0, cmp = 0;
      const hits: number[] = [];
      for (let i = 0; i < t.length; i++) {
        while (j > 0 && t[i] !== p[j]) { if (m !== "cmpOnce") cmp++; j = m === "mismatchReset" ? 0 : lps[j - 1]; }
        cmp++;
        if (t[i] === p[j]) j++;
        if (j === p.length) { hits.push(i - j + 1); j = m === "matchReset" ? 0 : lps[j - 1]; }
      }
      return `${hits.join(",")}|${cmp}`;
    };
    const truth = sim(null);
    if (new Set((["matchReset", "cmpOnce", "mismatchReset"] as Mut[]).map(sim).filter((o) => o !== truth)).size < 3) return null;
    const v: P = { t, p, lps };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, v, null);
      lineTags[l] = tagLines(code[l]!, [["while j > 0", "kmp-fallback"], ["while (j > 0", "kmp-fallback"], ["hits.append(i - j + 1)", "kmp-match-positions"], ["i - j + 1", "kmp-match-positions"], ["lps", "lps-definition"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, v, m)]));
    return {
      params: v,
      stem: `KMP search for "${p}" (LPS = [${v.lps.join(", ")}]) in "${t}". On a mismatch j falls back to lps[j − 1] while j > 0; after a full match j = lps[m − 1]. Each character comparison is counted. What is printed?`,
      difficulty,
      watchedVars: ["i", "j", "cmp"],
      code,
      lineTags,
      mutations: [
        { tag: "kmp-overlap-missed", whyWrong: "This output resets j to 0 after a match, so a match overlapping the previous one is missed. KMP continues from lps[m − 1].", code: mut("matchReset") },
        { tag: "kmp-comparisons-miscounted", whyWrong: "This count includes only one comparison per text character. Every failed comparison that triggers a fallback is a comparison too, so the count can exceed the text length.", code: mut("cmpOnce") },
        { tag: "lps-fallback-reset", whyWrong: "This output resets j to 0 on every mismatch, throwing away the border lps[j − 1] that is already known to match.", code: mut("mismatchReset") },
      ],
      explain: (answer) => `The text pointer only moves forward; after a mismatch the pattern pointer drops to the length of the longest proper border of the matched part. Output: ${answer}`,
    };
  },
};
