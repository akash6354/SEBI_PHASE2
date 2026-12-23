/**
 * Output questions on naive pattern search: try every shift s = 0..n-m, compare left to right stopping at the
 * first mismatch, count comparisons, and record every match (overlaps included). Wrong options are executed
 * mutations: shifts only up to n-m-1, jumping m positions after a match (overlaps missed), and comparing all m
 * characters at every shift (no early stop).
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "shortShifts" | "skipAfterMatch" | "noEarlyStop";
type P = { t: string; p: string };

function program(lang: Lang, v: P, m: Mut): string {
  const last = m === "shortShifts" ? "n - k" : "n - k + 1";
  if (lang === "python") {
    const inner = m === "noEarlyStop"
      ? ["    ok = True", "    for j in range(k):", "        cmp += 1", "        if t[s + j] != p[j]:", "            ok = False"]
      : ["    ok = True", "    for j in range(k):", "        cmp += 1", "        if t[s + j] != p[j]:", "            ok = False", "            break"];
    return [
      `t, p = "${v.t}", "${v.p}"`,
      "n, k = len(t), len(p)",
      "s, cmp, hits, shifts = 0, 0, [], 0",
      `while s < ${last}:`,
      "    shifts += 1",
      ...inner,
      "    if ok:",
      "        hits.append(s)",
      `    s += ${m === "skipAfterMatch" ? "k if ok else 1" : "1"}`,
      'print("hits=" + ",".join(map(str, hits)), "shifts=" + str(shifts), "cmp=" + str(cmp))',
    ].join("\n");
  }
  const java = lang === "java";
  const at = (s: string, i: string) => (java ? `${s}.charAt(${i})` : `${s}[${i}]`);
  const lines = [
    java ? `String t = "${v.t}", p = "${v.p}";` : `std::string t = "${v.t}", p = "${v.p}";`,
    `int n = ${v.t.length}, k = ${v.p.length}, s = 0, cmp = 0, shifts = 0;`,
    java ? "StringBuilder hits = new StringBuilder();" : "std::string hits;",
    `while (s < ${last}) {`,
    "    shifts++;",
    `    ${java ? "boolean" : "bool"} ok = true;`,
    `    for (int j = 0; j < k; j++) { cmp++; if (${at("t", "s + j")} != ${at("p", "j")}) { ok = false;${m === "noEarlyStop" ? "" : " break;"} } }`,
    `    if (ok) ${java ? 'hits.append(hits.length() > 0 ? "," : "").append(s);' : 'hits += (hits.empty() ? "" : ",") + std::to_string(s);'}`,
    `    s += ${m === "skipAfterMatch" ? "ok ? k : 1" : "1"};`,
    "}",
    java ? 'System.out.println("hits=" + hits + " shifts=" + shifts + " cmp=" + cmp);' : 'std::cout << "hits=" << hits << " shifts=" << shifts << " cmp=" << cmp << std::endl;',
  ];
  return java ? javaProg(lines) : cppProg(lines, "", "#include <iostream>\n#include <string>");
}

export const template: Template = {
  id: "tpl-naive-shifts",
  version: "1",
  nodeIds: ["algo.pattern.naive"],
  type: "output",
  subconcepts: ["naive-shifts", "naive-comparisons"],
  languages: LANGS3,
  seeds: 160, // the two-matches filter keeps about a third of the seeds
  generate(seed) {
    const r = prng(seed + 8443);
    const difficulty = difficultyOf(seed);
    const n = { easy: 7, medium: 8, hard: 9, exam_plus: 10 }[difficulty];
    const p = r.pick(["aa", "aba", "ab", "bab", "aab"]);
    const t = Array.from({ length: n }, () => r.pick(["a", "b"])).join("");
    const hits: number[] = [];
    for (let s = 0; s + p.length <= n; s++) if (t.startsWith(p, s)) hits.push(s);
    if (hits.length < 2 || hits[hits.length - 1] !== n - p.length && r.chance(0.3)) return null;
    const v: P = { t, p };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, v, null);
      lineTags[l] = tagLines(code[l]!, [["n - k + 1", "naive-shifts"], ["break", "naive-comparisons"], ["cmp += 1", "naive-comparisons"], ["cmp++", "naive-comparisons"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, v, m)]));
    return {
      params: v,
      stem: `Naive search for "${p}" in "${t}": every shift s from 0 to n - m is tried, characters are compared left to right until a mismatch, and every match is recorded (overlaps included). The program prints the match positions, the number of shifts tried and the number of character comparisons. What is printed?`,
      difficulty,
      watchedVars: ["s", "j", "cmp"],
      code,
      lineTags,
      mutations: [
        { tag: "naive-shift-count", whyWrong: `This output stops before the last shift. Shifts run 0..n - m inclusive: ${n - p.length + 1} of them.`, code: mut("shortShifts") },
        { tag: "naive-overlap-missed", whyWrong: "This output jumps past the whole match after finding one, missing overlapping matches. The naive search moves by 1 every time.", code: mut("skipAfterMatch") },
        { tag: "naive-compare-all", whyWrong: "This count compares all m characters at every shift. The comparison loop stops at the first mismatch.", code: mut("noEarlyStop") },
      ],
      explain: (answer) => `There are ${n - p.length + 1} shifts; each compares until the first mismatch (or all ${p.length} characters on a match). Output: ${answer}`,
    };
  },
};
