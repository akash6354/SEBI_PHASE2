/**
 * Output questions on the minimum path sum from the top-left to the bottom-right corner moving only right or
 * down: d[0][0] = g[0][0]; the first row and column accumulate; d[r][c] = g[r][c] + min(d[r−1][c], d[r][c−1]).
 * The program prints the minimum and the bottom row of d. Wrong options are executed mutations: a greedy walk
 * (always step to the smaller neighbour), max instead of min, and the first row/column left as the cell values.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "greedy" | "useMax" | "edgeRaw";
type P = { g: number[][] };

function program(lang: Lang, p: P, m: Mut): string {
  const R = p.g.length, C = p.g[0].length;
  const pick = m === "useMax" ? "max" : "min";
  if (lang === "python") {
    if (m === "greedy") {
      return [`g = [${p.g.map((x) => `[${x.join(", ")}]`).join(", ")}]`, "R, C = len(g), len(g[0])", "r = c = 0", "s = g[0][0]", "while r < R - 1 or c < C - 1:", "    if r == R - 1 or (c < C - 1 and g[r][c + 1] <= g[r + 1][c]):", "        c += 1", "    else:", "        r += 1", "    s += g[r][c]", `print(s, "-")`].join("\n");
    }
    return [
      `g = [${p.g.map((x) => `[${x.join(", ")}]`).join(", ")}]`,
      "R, C = len(g), len(g[0])",
      "d = [[0] * C for _ in range(R)]",
      "for r in range(R):",
      "    for c in range(C):",
      "        if r == 0 and c == 0:",
      "            d[r][c] = g[0][0]",
      "        elif r == 0:",
      `            d[r][c] = g[r][c]${m === "edgeRaw" ? "" : " + d[r][c - 1]"}`,
      "        elif c == 0:",
      `            d[r][c] = g[r][c]${m === "edgeRaw" ? "" : " + d[r - 1][c]"}`,
      "        else:",
      `            d[r][c] = g[r][c] + ${pick}(d[r - 1][c], d[r][c - 1])`,
      'print(d[R - 1][C - 1], " ".join(map(str, d[R - 1])))',
    ].join("\n");
  }
  const java = lang === "java";
  const mx = java ? `Math.${pick}` : `std::${pick}`;
  const grid = java ? `int[][] g = {${p.g.map((x) => `{${x.join(", ")}}`).join(", ")}};` : `std::vector<std::vector<int>> g = {${p.g.map((x) => `{${x.join(", ")}}`).join(", ")}};`;
  if (m === "greedy") {
    const lines = [grid, `int R = ${R}, C = ${C}, r = 0, c = 0, s = g[0][0];`, "while (r < R - 1 || c < C - 1) { if (r == R - 1 || (c < C - 1 && g[r][c + 1] <= g[r + 1][c])) c++; else r++; s += g[r][c]; }", java ? 'System.out.println(s + " -");' : 'std::cout << s << " -" << std::endl;'];
    return java ? javaProg(lines) : cppProg(lines, "", "#include <iostream>\n#include <vector>");
  }
  const lines = [
    grid,
    `int R = ${R}, C = ${C};`,
    java ? "int[][] d = new int[R][C];" : "std::vector<std::vector<int>> d(R, std::vector<int>(C, 0));",
    "for (int r = 0; r < R; r++) for (int c = 0; c < C; c++) {",
    "    if (r == 0 && c == 0) d[r][c] = g[0][0];",
    `    else if (r == 0) d[r][c] = g[r][c]${m === "edgeRaw" ? "" : " + d[r][c - 1]"};`,
    `    else if (c == 0) d[r][c] = g[r][c]${m === "edgeRaw" ? "" : " + d[r - 1][c]"};`,
    `    else d[r][c] = g[r][c] + ${mx}(d[r - 1][c], d[r][c - 1]);`,
    "}",
    java ? "StringBuilder s = new StringBuilder();" : "std::string s;",
    `for (int c = 0; c < C; c++) ${java ? 's.append(" ").append(d[R - 1][c]);' : 's += " " + std::to_string(d[R - 1][c]);'}`,
    java ? "System.out.println(d[R - 1][C - 1] + s.toString());" : "std::cout << d[R - 1][C - 1] << s << std::endl;",
  ];
  return java ? javaProg(lines) : cppProg(lines, "", "#include <algorithm>\n#include <iostream>\n#include <string>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-min-path-sum",
  version: "1",
  nodeIds: ["algo.dp.grid-paths"],
  type: "output",
  subconcepts: ["min-path-sum", "grid-first-row-col", "grid-paths-recurrence"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 2459);
    const difficulty = difficultyOf(seed);
    const R = { easy: 3, medium: 3, hard: 4, exam_plus: 4 }[difficulty], C = { easy: 3, medium: 4, hard: 4, exam_plus: 5 }[difficulty];
    const g = Array.from({ length: R }, () => Array.from({ length: C }, () => r.int(1, 9)));
    const p: P = { g };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["min(d[r - 1][c]", "min-path-sum"], ["Math.min(d", "min-path-sum"], ["std::min(d", "min-path-sum"], ["+ d[r][c - 1]", "grid-first-row-col"], ["g[r][c] + ", "grid-paths-recurrence"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Grid ${g.map((x) => x.join(" ")).join(" / ")}. Moving only right or down from the top-left to the bottom-right corner, d[r][c] is the smallest sum of cells on a path to (r, c), including both ends. The program prints the minimum sum and the bottom row of d. What is printed?`,
      difficulty,
      watchedVars: ["d", "r", "c"],
      code,
      lineTags,
      mutations: [
        { tag: "grid-greedy-path", whyWrong: "This output walks greedily, always stepping to the smaller next cell (and prints no table). A cheap step now can lead into expensive cells; the DP compares whole path sums.", code: mut("greedy") },
        { tag: "grid-paths-wrong", whyWrong: "This table takes the larger neighbour, giving the most expensive path. The minimum path sum takes min(d[r−1][c], d[r][c−1]).", code: mut("useMax") },
        { tag: "grid-edge-init-wrong", whyWrong: "This table leaves the first row and column as plain cell values. A cell on the edge has only one way in, so its d accumulates along the edge.", code: mut("edgeRaw") },
      ],
      explain: (answer) => `Each cell adds its value to the cheaper of the two cells it can be reached from; the edges accumulate. Output: ${answer}`,
    };
  },
};
