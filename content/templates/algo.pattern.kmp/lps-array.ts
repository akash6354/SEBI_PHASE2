/**
 * Random patterns over a small alphabet; the program prints the LPS array. Wrong options are the outputs of
 * programs with one classic mistake: fallback reset to 0, a single fallback (if instead of while), shortening
 * the border by one, or starting at i = 0 (counting the whole string as its own border). All terminate.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "reset" | "single" | "dec" | "fromzero" | "late";

/** Mirrors the generated programs; used only to reject seeds whose mutants coincide with the answer. */
function simulate(p: string, mut: Mut): string {
  const lps = new Array(p.length).fill(0);
  let k = 0;
  for (let i = mut === "fromzero" ? 0 : 1; i < p.length; i++) {
    if (mut === "single") {
      if (k > 0 && p[i] !== p[k]) k = lps[k - 1];
    } else {
      while (k > 0 && p[i] !== p[k]) k = mut === "reset" ? 0 : mut === "dec" ? k - 1 : lps[k - 1];
    }
    if (mut === "late") lps[i] = k;
    if (p[i] === p[k]) k++;
    if (mut !== "late") lps[i] = k;
  }
  return lps.join(" ");
}

function makePattern(seed: number): { p: string; difficulty: Difficulty } | null {
  const r = prng(seed + 1357911);
  const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
  const len = { easy: 6, medium: 7, hard: r.int(8, 9), exam_plus: r.int(9, 10) }[difficulty];
  const alphabet = (difficulty === "exam_plus" && r.chance(0.4) ? "ABC" : "AB").split("");
  // random patterns, always starting with A; the mutant filter below keeps only those with real fallbacks
  let p = "A";
  while (p.length < len) p += r.pick(alphabet);
  const right = simulate(p, null);
  const outs = new Set((["reset", "single", "dec", "fromzero", "late"] as const).map((m) => simulate(p, m)).filter((o) => o !== right));
  if (outs.size < 3) return null;
  return { p, difficulty };
}

function program(lang: Lang, p: string, mut: Mut): string {
  const start = mut === "fromzero" ? 0 : 1;
  const fallC = mut === "reset" ? "k = 0" : mut === "dec" ? "k--" : "k = lps[k - 1]";
  const fallPy = mut === "reset" ? "k = 0" : mut === "dec" ? "k -= 1" : "k = lps[k - 1]";
  const loop = mut === "single" ? "if" : "while";
  if (lang === "python") {
    return [
      `p = "${p}"`,
      "lps = [0] * len(p)",
      "k = 0",
      `for i in range(${start}, len(p)):`,
      `    ${loop} k > 0 and p[i] != p[k]:`,
      `        ${fallPy}`,
      ...(mut === "late" ? ["    lps[i] = k"] : []),
      "    if p[i] == p[k]:",
      "        k += 1",
      ...(mut === "late" ? [] : ["    lps[i] = k"]),
      "print(*lps)",
    ].join("\n");
  }
  if (lang === "java") {
    return [
      "public class Main {",
      "    public static void main(String[] args) {",
      `        String p = "${p}";`,
      "        int[] lps = new int[p.length()];",
      `        for (int i = ${start}, k = 0; i < p.length(); i++) {`,
      `            ${loop} (k > 0 && p.charAt(i) != p.charAt(k)) ${fallC};`,
      ...(mut === "late" ? ["            lps[i] = k;"] : []),
      "            if (p.charAt(i) == p.charAt(k)) k++;",
      ...(mut === "late" ? [] : ["            lps[i] = k;"]),
      "        }",
      "        StringBuilder sb = new StringBuilder();",
      "        for (int v : lps) sb.append(v).append(' ');",
      "        System.out.println(sb.toString().trim());",
      "    }",
      "}",
    ].join("\n");
  }
  if (lang === "cpp") {
    return [
      "#include <iostream>",
      "#include <string>",
      "#include <vector>",
      "int main() {",
      `    std::string p = "${p}";`,
      "    std::vector<int> lps(p.size(), 0);",
      `    for (size_t i = ${start}, k = 0; i < p.size(); i++) {`,
      `        ${loop} (k > 0 && p[i] != p[k]) ${fallC};`,
      ...(mut === "late" ? ["        lps[i] = k;"] : []),
      "        if (p[i] == p[k]) k++;",
      ...(mut === "late" ? [] : ["        lps[i] = k;"]),
      "    }",
      "    for (size_t i = 0; i < lps.size(); i++) std::cout << lps[i] << (i + 1 < lps.size() ? ' ' : '\\n');",
      "    return 0;",
      "}",
    ].join("\n");
  }
  return [
    "#include <stdio.h>",
    "#include <string.h>",
    "int main(void) {",
    `    const char *p = "${p}";`,
    `    int m = (int)strlen(p), lps[${p.length}] = {0};`,
    `    for (int i = ${start}, k = 0; i < m; i++) {`,
    `        ${loop} (k > 0 && p[i] != p[k]) ${fallC};`,
    ...(mut === "late" ? ["        lps[i] = k;"] : []),
    "        if (p[i] == p[k]) k++;",
    ...(mut === "late" ? [] : ["        lps[i] = k;"]),
    "    }",
    "    for (int i = 0; i < m; i++) printf(\"%d%c\", lps[i], i + 1 < m ? ' ' : '\\n');",
    "    return 0;",
    "}",
  ].join("\n");
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];
const WHY: Record<Exclude<Mut, null>, [string, string]> = {
  reset: ["lps-fallback-reset", "This resets k to 0 on a mismatch, losing shorter borders. The fallback is k = lps[k − 1]."],
  single: ["kmp-single-fallback", "This falls back only once per character. Keep falling back (while) until the characters match or k is 0."],
  dec: ["lps-fallback-reset", "This shortens the border by one character at a time, which does not give real borders. Jump to lps[k − 1]."],
  late: ["off-by-one-bound", "This stores lps[i] BEFORE extending the border with the matching character, so every value lags one step behind."],
  fromzero: ["lps-not-proper", "This counts the whole string as its own border (lps[0] = 1). Borders must be proper: lps[0] = 0 and lps[i] ≤ i."],
};

export const template: Template = {
  id: "tpl-kmp-lps",
  version: "2",
  nodeIds: ["algo.pattern.kmp"],
  type: "output",
  subconcepts: ["lps-definition", "lps-computation", "kmp-fallback"],
  languages: LANGS,
  seeds: 260,
  generate(seed) {
    const g = makePattern(seed);
    if (!g) return null;
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, g.p, null);
      lineTags[l] = tagLines(code[l]!, [["k = lps[k - 1]", "kmp-fallback"], ["lps[i] = k", "lps-computation"], ["for", "lps-definition"]]);
    }
    return {
      params: { p: g.p },
      stem: `The program builds the LPS array of the pattern ${g.p}. What does it print?`,
      difficulty: g.difficulty,
      watchedVars: ["k", "lps"],
      code,
      lineTags,
      mutations: (Object.keys(WHY) as Exclude<Mut, null>[]).map((m) => ({ tag: WHY[m][0], whyWrong: WHY[m][1], code: Object.fromEntries(LANGS.map((l) => [l, program(l, g.p, m)])) })),
      explain: (answer) => `lps[i] is the length of the longest proper prefix of ${g.p}[0..i] that is also its suffix. k carries the current border: a matching character extends it; a mismatch falls back to lps[k − 1] (repeatedly) until the characters match or k is 0. Result: ${answer}`,
    };
  },
};
