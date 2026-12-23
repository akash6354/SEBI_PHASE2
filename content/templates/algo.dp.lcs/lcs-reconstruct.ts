/**
 * Output questions on recovering an LCS string from the table: from (n, m), a match moves diagonally and records the
 * character; otherwise move UP when L[i−1][j] >= L[i][j−1], else LEFT. The program prints the length and the
 * LCS found (ties broken towards "up"). Wrong options are executed mutations: ties broken towards "left" (a
 * different LCS of the same length), the longest common SUBSTRING computed instead, and the characters collected
 * without reversing (back to front).
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "tieLeft" | "substring" | "noReverse";
type P = { x: string; y: string };

function program(lang: Lang, p: P, m: Mut): string {
  const up = m === "tieLeft" ? ">" : ">=";
  if (lang === "python") {
    if (m === "substring") {
      return [`x, y = "${p.x}", "${p.y}"`, "best, end = 0, 0", "L = [[0] * (len(y) + 1) for _ in range(len(x) + 1)]", "for i in range(1, len(x) + 1):", "    for j in range(1, len(y) + 1):", "        if x[i - 1] == y[j - 1]:", "            L[i][j] = L[i - 1][j - 1] + 1", "            if L[i][j] > best:", "                best, end = L[i][j], i", 'print(best, x[end - best:end])'].join("\n");
    }
    return [
      `x, y = "${p.x}", "${p.y}"`,
      "n, m = len(x), len(y)",
      "L = [[0] * (m + 1) for _ in range(n + 1)]",
      "for i in range(1, n + 1):",
      "    for j in range(1, m + 1):",
      "        L[i][j] = L[i - 1][j - 1] + 1 if x[i - 1] == y[j - 1] else max(L[i - 1][j], L[i][j - 1])",
      "i, j, out = n, m, []",
      "while i > 0 and j > 0:",
      "    if x[i - 1] == y[j - 1]:",
      "        out.append(x[i - 1])",
      "        i, j = i - 1, j - 1",
      `    elif L[i - 1][j] ${up} L[i][j - 1]:`,
      "        i -= 1",
      "    else:",
      "        j -= 1",
      `print(L[n][m], "".join(${m === "noReverse" ? "out" : "reversed(out)"}))`,
    ].join("\n");
  }
  const java = lang === "java";
  const at = (s: string, i: string) => (java ? `${s}.charAt(${i})` : `${s}[${i}]`);
  const mx = java ? "Math.max" : "std::max";
  const head = [
    java ? `String x = "${p.x}", y = "${p.y}";` : `std::string x = "${p.x}", y = "${p.y}";`,
    `int n = ${p.x.length}, m = ${p.y.length};`,
    java ? "int[][] L = new int[n + 1][m + 1];" : "std::vector<std::vector<int>> L(n + 1, std::vector<int>(m + 1, 0));",
  ];
  if (m === "substring") {
    const lines = [...head, "int best = 0, end = 0;", `for (int i = 1; i <= n; i++) for (int j = 1; j <= m; j++) if (${at("x", "i - 1")} == ${at("y", "j - 1")}) { L[i][j] = L[i - 1][j - 1] + 1; if (L[i][j] > best) { best = L[i][j]; end = i; } }`, java ? 'System.out.println(best + " " + x.substring(end - best, end));' : 'std::cout << best << " " << x.substr(end - best, best) << std::endl;'];
    return java ? javaProg(lines) : cppProg(lines, "", "#include <iostream>\n#include <string>\n#include <vector>");
  }
  const lines = [
    ...head,
    `for (int i = 1; i <= n; i++) for (int j = 1; j <= m; j++) L[i][j] = ${at("x", "i - 1")} == ${at("y", "j - 1")} ? L[i - 1][j - 1] + 1 : ${mx}(L[i - 1][j], L[i][j - 1]);`,
    java ? "StringBuilder out = new StringBuilder();" : "std::string out;",
    `int i = n, j = m;`,
    `while (i > 0 && j > 0) { if (${at("x", "i - 1")} == ${at("y", "j - 1")}) { out${java ? ".append" : " += "}(${at("x", "i - 1")}); i--; j--; } else if (L[i - 1][j] ${up} L[i][j - 1]) i--; else j--; }`,
    ...(m === "noReverse" ? [] : [java ? "out.reverse();" : "std::reverse(out.begin(), out.end());"]),
    java ? 'System.out.println(L[n][m] + " " + out);' : 'std::cout << L[n][m] << " " << out << std::endl;',
  ];
  return java ? javaProg(lines) : cppProg(lines, "", "#include <algorithm>\n#include <iostream>\n#include <string>\n#include <vector>");
}

const WORDS = ["ABCBDAB", "BDCABA", "AGGTAB", "GXTXAYB", "ACCGGT", "GTCGTT", "BANANA", "ATANA", "CABBAC", "ABCAB", "BACBA", "ABAZDC", "BACBAD"];

export const template: Template = {
  id: "tpl-lcs-reconstruct",
  version: "1",
  nodeIds: ["algo.dp.lcs"],
  type: "output",
  subconcepts: ["lcs-reconstruct", "subsequence-vs-substring", "lcs-recurrence"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 4789);
    const difficulty = difficultyOf(seed);
    const [x, y] = r.shuffle(WORDS).slice(0, 2);
    if (difficulty === "easy" && x.length + y.length > 12) return null;
    const p: P = { x, y };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["L[i - 1][j - 1] + 1", "lcs-recurrence"], [">= L[i][j - 1]", "lcs-reconstruct"], ["reversed(out)", "lcs-reconstruct"], ["out.reverse()", "lcs-reconstruct"], ["std::reverse", "lcs-reconstruct"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `LCS of "${x}" and "${y}": after filling the table, the program walks back from the bottom-right corner — diagonal on a match (recording the character), otherwise up when L[i−1][j] >= L[i][j−1], else left — and prints the length and the recovered LCS. What is printed?`,
      difficulty,
      watchedVars: ["L", "i", "j"],
      code,
      lineTags,
      mutations: [
        { tag: "lcs-reconstruct-wrong", whyWrong: "This output breaks ties towards LEFT. Several LCSs can have the same length; the tie rule (up when >=) decides which one the walk recovers.", code: mut("tieLeft") },
        { tag: "lcs-substring-confused", whyWrong: "This output is the longest common SUBSTRING (contiguous). A subsequence may skip characters in both strings.", code: mut("substring") },
        { tag: "lcs-reverse-forgotten", whyWrong: "This output keeps the characters in the order the walk found them, back to front. The walk starts at the end, so the collected characters must be reversed.", code: mut("noReverse") },
      ],
      explain: (answer) => `The table gives the length; the walk from (n, m) collects matched characters from the end backwards, choosing up on ties, and reverses them. Output: ${answer}`,
    };
  },
};
