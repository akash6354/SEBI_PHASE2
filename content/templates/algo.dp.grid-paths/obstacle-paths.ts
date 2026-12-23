/**
 * Output questions on counting right/down paths in a grid with blocked cells. dp[0][0] = 1; a blocked cell is 0;
 * otherwise dp[r][c] = dp[r-1][c] + dp[r][c-1] (missing neighbours count 0). The program prints the number of
 * paths and the bottom row. Wrong options are executed mutations: obstacles ignored, the first row and column
 * set to 1 regardless of obstacles, and diagonal moves allowed as well.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "ignoreBlocks" | "edgeOnes" | "diagonal";
type P = { R: number; C: number; blocks: [number, number][] };

function program(lang: Lang, p: P, m: Mut): string {
  const blocked = m === "ignoreBlocks" ? "false" : "g[r][c] == 1";
  const edge = m === "edgeOnes" ? "(r == 0 || c == 0)" : "(r == 0 && c == 0)";
  const diag = m === "diagonal" ? " + (r > 0 && c > 0 ? d[r - 1][c - 1] : 0)" : "";
  const rows = Array.from({ length: p.R }, (_, r) => Array.from({ length: p.C }, (_, c) => (p.blocks.some(([br, bc]) => br === r && bc === c) ? 1 : 0)));
  if (lang === "python") {
    const pdiag = m === "diagonal" ? " + (d[r - 1][c - 1] if r > 0 and c > 0 else 0)" : "";
    return [
      `g = [${rows.map((x) => `[${x.join(", ")}]`).join(", ")}]`,
      "R, C = len(g), len(g[0])",
      "d = [[0] * C for _ in range(R)]",
      "for r in range(R):",
      "    for c in range(C):",
      `        if ${blocked === "false" ? "False" : blocked}:`,
      "            d[r][c] = 0",
      `        elif ${edge.replace(/\|\|/g, "or").replace(/&&/g, "and")}:`,
      "            d[r][c] = 1",
      "        else:",
      `            d[r][c] = (d[r - 1][c] if r > 0 else 0) + (d[r][c - 1] if c > 0 else 0)${pdiag}`,
      'print(d[R - 1][C - 1], " ".join(map(str, d[R - 1])))',
    ].join("\n");
  }
  const java = lang === "java";
  const lines = [
    java ? `int[][] g = {${rows.map((x) => `{${x.join(", ")}}`).join(", ")}};` : `std::vector<std::vector<int>> g = {${rows.map((x) => `{${x.join(", ")}}`).join(", ")}};`,
    `int R = ${p.R}, C = ${p.C};`,
    java ? "long[][] d = new long[R][C];" : "std::vector<std::vector<long>> d(R, std::vector<long>(C, 0));",
    "for (int r = 0; r < R; r++)",
    "    for (int c = 0; c < C; c++) {",
    `        if (${blocked}) d[r][c] = 0;`,
    `        else if ${edge} d[r][c] = 1;`,
    `        else d[r][c] = (r > 0 ? d[r - 1][c] : 0) + (c > 0 ? d[r][c - 1] : 0)${diag};`,
    "    }",
    java ? "StringBuilder s = new StringBuilder();" : "std::string s;",
    `for (int c = 0; c < C; c++) ${java ? 's.append(" ").append(d[R - 1][c]);' : 's += " " + std::to_string(d[R - 1][c]);'}`,
    java ? "System.out.println(d[R - 1][C - 1] + s.toString());" : "std::cout << d[R - 1][C - 1] << s << std::endl;",
  ];
  return java ? javaProg(lines) : cppProg(lines, "", "#include <iostream>\n#include <string>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-obstacle-paths",
  version: "1",
  nodeIds: ["algo.dp.grid-paths"],
  type: "output",
  subconcepts: ["grid-paths-recurrence", "grid-obstacles", "grid-first-row-col"],
  languages: LANGS3,
  seeds: 110, // about 40% of the seeds separate all three mutants
  generate(seed) {
    const r = prng(seed + 6353);
    const difficulty = difficultyOf(seed);
    const R = { easy: 3, medium: 3, hard: 4, exam_plus: 4 }[difficulty];
    const C = { easy: 3, medium: 4, hard: 4, exam_plus: 5 }[difficulty];
    const nb = { easy: 1, medium: 1, hard: 2, exam_plus: 2 }[difficulty];
    const cells: [number, number][] = [];
    for (let rr = 0; rr < R; rr++) for (let cc = 0; cc < C; cc++) if (!(rr === 0 && cc === 0) && !(rr === R - 1 && cc === C - 1)) cells.push([rr, cc]);
    const blocks = r.shuffle(cells).slice(0, nb);
    if (!blocks.some(([br, bc]) => br === 0 || bc === 0)) blocks[0] = r.pick(cells.filter(([br, bc]) => (br === 0) !== (bc === 0))); // one block on an edge
    const p: P = { R, C, blocks };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["g[r][c] == 1", "grid-obstacles"], ["d[r][c] = 1", "grid-first-row-col"], ["d[r - 1][c]", "grid-paths-recurrence"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `A ${R}×${C} grid has blocked cells at ${blocks.map(([br, bc]) => `(${br}, ${bc})`).join(" and ")} (row, column, from 0). Moving only right or down from (0, 0), d[r][c] counts the paths to each open cell. The program prints the number of paths to (${R - 1}, ${C - 1}) and the bottom row of d. What is printed?`,
      difficulty,
      watchedVars: ["d", "r", "c"],
      code,
      lineTags,
      mutations: [
        { tag: "grid-obstacle-ignored", whyWrong: "This output counts paths through blocked cells. A blocked cell has 0 paths, which also cuts off everything that could only be reached through it.", code: mut("ignoreBlocks") },
        { tag: "grid-edge-init-wrong", whyWrong: "This output sets the whole first row and column to 1. A block on an edge cuts off the cells beyond it, so they get 0, not 1.", code: mut("edgeOnes") },
        { tag: "grid-paths-wrong", whyWrong: "This output also counts diagonal steps. Only right and down moves are allowed, so each cell adds just the cell above and the cell to the left.", code: mut("diagonal") },
      ],
      explain: (answer) => `Each open cell adds the counts from above and from the left; blocked cells stay 0 and so do edge cells beyond a block. Output: ${answer}`,
    };
  },
};
