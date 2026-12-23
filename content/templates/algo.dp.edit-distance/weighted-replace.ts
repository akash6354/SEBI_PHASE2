/**
 * Output questions on edit distance when a replacement costs 2 (as much as a delete plus an insert) while insert
 * and delete cost 1: d[i][j] = d[i−1][j−1] on a match, else min(d[i−1][j] + 1, d[i][j−1] + 1, d[i−1][j−1] + 2).
 * The program prints the weighted distance and the unit-cost distance for comparison. Wrong options are executed
 * mutations: the replace cost left at 1 in the weighted table, the match case also charging 2, and the base row
 * and column taken as 0.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "rep1" | "matchCharged" | "base0";
type P = { x: string; y: string };

function program(lang: Lang, p: P, m: Mut): string {
  const rw = m === "rep1" ? 1 : 2;
  const matchW = m === "matchCharged" ? " + 2" : "";
  if (lang === "python") {
    return [
      "def ed(x, y, rep, match_cost):",
      "    n, m = len(x), len(y)",
      "    d = [[0] * (m + 1) for _ in range(n + 1)]",
      ...(m === "base0" ? [] : ["    for i in range(n + 1):", "        d[i][0] = i", "    for j in range(m + 1):", "        d[0][j] = j"]),
      "    for i in range(1, n + 1):",
      "        for j in range(1, m + 1):",
      "            if x[i - 1] == y[j - 1]:",
      "                d[i][j] = d[i - 1][j - 1] + match_cost",
      "            else:",
      "                d[i][j] = min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + rep)",
      "    return d[n][m]",
      `print(ed("${p.x}", "${p.y}", ${rw}, ${matchW ? 2 : 0}), ed("${p.x}", "${p.y}", 1, 0))`,
    ].join("\n");
  }
  const java = lang === "java";
  const mn = java ? "Math.min" : "std::min";
  const S = java ? "String" : "const std::string &";
  const at = (s: string, i: string) => (java ? `${s}.charAt(${i})` : `${s}[${i}]`);
  const helper = [
    `${java ? "    static " : ""}int ed(${S} x, ${S} y, int rep, int matchCost) {`,
    `        int n = ${java ? "x.length()" : "(int) x.size()"}, m = ${java ? "y.length()" : "(int) y.size()"};`,
    java ? "        int[][] d = new int[n + 1][m + 1];" : "        std::vector<std::vector<int>> d(n + 1, std::vector<int>(m + 1, 0));",
    ...(m === "base0" ? [] : ["        for (int i = 0; i <= n; i++) d[i][0] = i;", "        for (int j = 0; j <= m; j++) d[0][j] = j;"]),
    `        for (int i = 1; i <= n; i++) for (int j = 1; j <= m; j++) d[i][j] = ${at("x", "i - 1")} == ${at("y", "j - 1")} ? d[i - 1][j - 1] + matchCost : ${mn}(${mn}(d[i - 1][j] + 1, d[i][j - 1] + 1), d[i - 1][j - 1] + rep);`,
    "        return d[n][m];",
    "    }",
  ].join("\n");
  const lines = [java ? `System.out.println(ed("${p.x}", "${p.y}", ${rw}, ${matchW ? 2 : 0}) + " " + ed("${p.x}", "${p.y}", 1, 0));` : `std::cout << ed("${p.x}", "${p.y}", ${rw}, ${matchW ? 2 : 0}) << " " << ed("${p.x}", "${p.y}", 1, 0) << std::endl;`];
  return java ? javaProg(lines, helper) : cppProg(lines, helper, "#include <algorithm>\n#include <iostream>\n#include <string>\n#include <vector>");
}

const WORDS = ["kitten", "sitting", "flaw", "lawn", "intent", "intend", "spark", "park", "trace", "crate", "plane", "planet", "abode", "adobe"];

export const template: Template = {
  id: "tpl-edit-weighted-replace",
  version: "1",
  nodeIds: ["algo.dp.edit-distance"],
  type: "output",
  subconcepts: ["edit-operations", "edit-distance-recurrence", "edit-base-cases"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 2713);
    const difficulty = difficultyOf(seed);
    const [x, y] = r.shuffle(WORDS).slice(0, 2);
    if (difficulty === "easy" && Math.abs(x.length - y.length) > 2) return null;
    const p: P = { x, y };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["+ rep", "edit-operations"], ["d[i - 1][j] + 1", "edit-distance-recurrence"], ["d[i][0] = i", "edit-base-cases"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Edit distance from "${x}" to "${y}" where insert and delete cost 1 but a replacement costs 2 (it is worth no more than a delete plus an insert). The program prints this weighted distance, then the usual distance with every operation costing 1. What is printed?`,
      difficulty,
      watchedVars: ["d"],
      code,
      lineTags,
      mutations: [
        { tag: "edit-ops-miscount", whyWrong: "This output still charges 1 for a replacement in the first table. With replace = 2 the weighted distance equals the number of deletions plus insertions needed.", code: mut("rep1") },
        { tag: "edit-match-cost", whyWrong: "This output charges for matching characters. A match copies the diagonal at no cost.", code: mut("matchCharged") },
        { tag: "edit-base-wrong", whyWrong: "This output starts row 0 and column 0 at 0. Turning a prefix of length i into the empty string needs i deletions.", code: mut("base0") },
      ],
      explain: (answer) => `With replace = 2 a substitution never beats delete + insert, so the weighted distance is |x| + |y| − 2·LCS; the unit-cost distance can be smaller. Output: ${answer}`,
    };
  },
};
