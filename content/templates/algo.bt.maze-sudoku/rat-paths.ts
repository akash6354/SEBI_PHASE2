/**
 * Output questions on the rat-in-a-maze backtracking search with moves Down then Right: from (0, 0) to the
 * bottom-right corner through open cells (1). The program prints the FIRST path found (as D/R letters) and the
 * number of paths. Wrong options are executed mutations: trying Right before Down, walls ignored, and the search
 * stopping after the first path.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "rightFirst" | "noWalls" | "stopFirst";
type P = { g: number[][] };

function program(lang: Lang, p: P, m: Mut): string {
  const R = p.g.length, C = p.g[0].length;
  const open = m === "noWalls" ? "true" : "g[r][c] == 1";
  const moves = m === "rightFirst" ? [["0", "1", "R"], ["1", "0", "D"]] : [["1", "0", "D"], ["0", "1", "R"]];
  const keep = "count == 1";
  if (lang === "python") {
    return [
      `g = [${p.g.map((r) => `[${r.join(", ")}]`).join(", ")}]`,
      "R, C = len(g), len(g[0])",
      'count, first, path = 0, "-", []',
      "def go(r, c):",
      "    global count, first",
      ...(m === "stopFirst" ? ["    if count:", "        return"] : []),
      `    if r >= R or c >= C or not (${open === "true" ? "True" : open}):`,
      "        return",
      "    if r == R - 1 and c == C - 1:",
      "        count += 1",
      `        if ${keep}:`,
      '            first = "".join(path)',
      "        return",
      ...moves.flatMap(([dr, dc, ch]) => [`    path.append("${ch}")`, `    go(r + ${dr}, c + ${dc})`, "    path.pop()"]),
      "go(0, 0)",
      "print(first, count)",
    ].join("\n");
  }
  const java = lang === "java";
  const ind = java ? "    " : "";
  const st = java ? "static " : "";
  const helper = [
    java ? `${ind}static int[][] g = {${p.g.map((r) => `{${r.join(", ")}}`).join(", ")}};` : `int g[${R}][${C}] = {${p.g.map((r) => `{${r.join(", ")}}`).join(", ")}};`,
    `${ind}${st}int count = 0;`,
    java ? `${ind}static String first = "-";` : 'std::string first = "-";',
    java ? `${ind}static StringBuilder path = new StringBuilder();` : "std::string path;",
    `${ind}${st}void go(int r, int c) {`,
    ...(m === "stopFirst" ? [`${ind}    if (count > 0) return;`] : []),
    `${ind}    if (r >= ${R} || c >= ${C} || !(${open})) return;`,
    `${ind}    if (r == ${R - 1} && c == ${C - 1}) { count++; if (${keep}) first = ${java ? "path.toString()" : "path"}; return; }`,
    ...moves.map(([dr, dc, ch]) => `${ind}    path.${java ? "append" : "push_back"}('${ch}'); go(r + ${dr}, c + ${dc}); ${java ? "path.setLength(path.length() - 1)" : "path.pop_back()"};`),
    `${ind}}`,
  ].join("\n");
  const lines = ["go(0, 0);", java ? 'System.out.println(first + " " + count);' : 'std::cout << first << " " << count << std::endl;'];
  return java ? javaProg(lines, helper) : cppProg(lines, helper, "#include <iostream>\n#include <string>");
}

export const template: Template = {
  id: "tpl-rat-paths",
  version: "1",
  nodeIds: ["algo.bt.maze-sudoku"],
  type: "output",
  subconcepts: ["maze-direction-order"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 2557);
    const difficulty = difficultyOf(seed);
    const R = { easy: 3, medium: 3, hard: 4, exam_plus: 4 }[difficulty];
    const C = { easy: 3, medium: 4, hard: 4, exam_plus: 5 }[difficulty];
    const g = Array.from({ length: R }, () => Array.from({ length: C }, () => (r.chance(0.25) ? 0 : 1)));
    g[0][0] = 1; g[R - 1][C - 1] = 1;
    // count paths in TS so the instance has at least two (first ≠ last, order matters)
    const cnt = (y: number, x: number): number => (y >= R || x >= C || !g[y][x] ? 0 : y === R - 1 && x === C - 1 ? 1 : cnt(y + 1, x) + cnt(y, x + 1));
    if (cnt(0, 0) < 2) return null;
    if (!g.flat().includes(0)) return null;
    const p: P = { g };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["\"D\"", "maze-direction-order"], ["'D'", "maze-direction-order"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Maze (1 = open, 0 = wall): ${g.map((row) => row.join("")).join(" / ")}. A backtracking search from the top-left to the bottom-right corner tries Down before Right. The program prints the first path found (as D/R letters) and the total number of paths. What is printed?`,
      difficulty,
      watchedVars: ["r", "c", "path"],
      code,
      lineTags,
      mutations: [
        { tag: "maze-order-ignored", whyWrong: "This output tries Right before Down. The move order decides which path is found first; here Down is tried first.", code: mut("rightFirst") },
        { tag: "grid-obstacle-ignored", whyWrong: "This output walks through walls. A cell with 0 ends that branch.", code: mut("noWalls") },
        { tag: "backtrack-stops-at-first", whyWrong: "This output stops searching after the first path, so it counts 1. The search here keeps backtracking to count every path.", code: mut("stopFirst") },
      ],
      explain: (answer) => `Depth-first search with Down before Right reaches the goal first along the path that goes down as early as possible; counting every completed path gives the total. Output: ${answer}`,
    };
  },
};
