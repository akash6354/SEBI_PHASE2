/**
 * Output questions on the edit-distance (Levenshtein) table: d[i][0] = i, d[0][j] = j; d[i][j] = d[i-1][j-1] when
 * the characters match, else 1 + min(insert, delete, replace). The program prints the distance and the last row.
 * Wrong options are executed mutations: base row/column left at 0, a match still charged 1, and replacement
 * not allowed (insert/delete only).
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "base0" | "matchCost" | "noReplace";
type P = { x: string; y: string };

function program(lang: Lang, p: P, m: Mut): string {
  const match = m === "matchCost" ? "d[i - 1][j - 1] + 1" : "d[i - 1][j - 1]";
  const rep = m === "noReplace" ? "" : ", d[i - 1][j - 1]";
  if (lang === "python") {
    return [
      `x, y = "${p.x}", "${p.y}"`,
      "n, m = len(x), len(y)",
      "d = [[0] * (m + 1) for _ in range(n + 1)]",
      ...(m === "base0" ? [] : ["for i in range(n + 1):", "    d[i][0] = i", "for j in range(m + 1):", "    d[0][j] = j"]),
      "for i in range(1, n + 1):",
      "    for j in range(1, m + 1):",
      "        if x[i - 1] == y[j - 1]:",
      `            d[i][j] = ${match}`,
      "        else:",
      `            d[i][j] = 1 + min(d[i - 1][j], d[i][j - 1]${rep})`,
      'print(d[n][m], " ".join(map(str, d[n])))',
    ].join("\n");
  }
  const java = lang === "java";
  const at = (s: string, i: string) => (java ? `${s}.charAt(${i})` : `${s}[${i}]`);
  const min = (xs: string) => (java ? (rep ? `Math.min(Math.min(d[i - 1][j], d[i][j - 1]), d[i - 1][j - 1])` : "Math.min(d[i - 1][j], d[i][j - 1])") : `std::min({${xs}})`);
  const lines = [
    java ? `String x = "${p.x}", y = "${p.y}";` : `std::string x = "${p.x}", y = "${p.y}";`,
    `int n = ${p.x.length}, m = ${p.y.length};`,
    java ? "int[][] d = new int[n + 1][m + 1];" : "std::vector<std::vector<int>> d(n + 1, std::vector<int>(m + 1, 0));",
    ...(m === "base0" ? [] : ["for (int i = 0; i <= n; i++) d[i][0] = i;", "for (int j = 0; j <= m; j++) d[0][j] = j;"]),
    "for (int i = 1; i <= n; i++)",
    "    for (int j = 1; j <= m; j++)",
    `        d[i][j] = ${at("x", "i - 1")} == ${at("y", "j - 1")} ? ${match} : 1 + ${min(`d[i - 1][j], d[i][j - 1]${rep}`)};`,
    java ? "StringBuilder s = new StringBuilder();" : "std::string s;",
    `for (int j = 0; j <= m; j++) ${java ? 's.append(" ").append(d[n][j]);' : 's += " " + std::to_string(d[n][j]);'}`,
    java ? "System.out.println(d[n][m] + s.toString());" : "std::cout << d[n][m] << s << std::endl;",
  ];
  return java ? javaProg(lines) : cppProg(lines, "", "#include <algorithm>\n#include <iostream>\n#include <string>\n#include <vector>");
}

const WORDS = ["cat", "cart", "chart", "art", "rat", "tar", "star", "stare", "sort", "short", "port", "spot", "stop", "top", "tops", "post"];

export const template: Template = {
  id: "tpl-edit-table",
  version: "1",
  nodeIds: ["algo.dp.edit-distance"],
  type: "output",
  subconcepts: ["edit-distance-recurrence", "edit-base-cases", "edit-operations", "edit-table-fill"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 2273);
    const difficulty = difficultyOf(seed);
    const [x, y] = r.shuffle(WORDS).slice(0, 2);
    if (difficulty === "easy" && Math.abs(x.length - y.length) > 1) return null;
    const p: P = { x, y };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["d[i][0] = i", "edit-base-cases"], ["d[0][j] = j", "edit-base-cases"], ["1 + min", "edit-distance-recurrence"], ["d[i - 1][j - 1]", "edit-operations"], ["for j in range(1", "edit-table-fill"], ["for (int j = 1", "edit-table-fill"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Edit distance from "${x}" to "${y}" with insert, delete and replace each costing 1. The table d has d[i][0] = i and d[0][j] = j; a match copies the diagonal, otherwise 1 + the minimum of the three neighbours. The program prints the distance and then the last row of the table. What is printed?`,
      difficulty,
      watchedVars: ["d", "i", "j"],
      code,
      lineTags,
      mutations: [
        { tag: "edit-base-wrong", whyWrong: "This table leaves row 0 and column 0 at 0. Turning a prefix of length i into the empty string needs i deletions, so d[i][0] = i (and d[0][j] = j).", code: mut("base0") },
        { tag: "edit-match-cost", whyWrong: "This table charges 1 even when the characters match. A match costs nothing: d[i][j] = d[i-1][j-1].", code: mut("matchCost") },
        { tag: "edit-ops-miscount", whyWrong: "This table allows only insertions and deletions. A replacement (the diagonal + 1) is a single operation.", code: mut("noReplace") },
      ],
      explain: (answer) => `Fill the table row by row from the base cases; each cell is the cheapest way to turn x[0..i) into y[0..j). Output: ${answer}`,
    };
  },
};
