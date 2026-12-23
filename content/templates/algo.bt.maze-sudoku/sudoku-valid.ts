/**
 * Output questions on the Sudoku placement test used by backtracking, on a 4×4 board with 2×2 boxes: digit d may
 * go at (r, c) only if it is not already in row r, column c, or the 2×2 box containing (r, c). The program prints,
 * for several (r, c, d) candidates, whether each is allowed. Wrong options are executed mutations: the box check
 * skipped, the box located with r % 2 instead of r − r % 2, and the column check skipped.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "noBox" | "boxMod" | "noCol";
type P = { g: number[][]; cands: [number, number, number][] };

function program(lang: Lang, p: P, m: Mut): string {
  const br = m === "boxMod" ? "r % 2 * 2" : "r - r % 2", bc = m === "boxMod" ? "c % 2 * 2" : "c - c % 2";
  if (lang === "python") {
    return [
      `g = [${p.g.map((x) => `[${x.join(", ")}]`).join(", ")}]`,
      "def ok(r, c, d):",
      "    if d in g[r]:",
      "        return False",
      ...(m === "noCol" ? [] : ["    if any(g[i][c] == d for i in range(4)):", "        return False"]),
      ...(m === "noBox" ? [] : [`    r0, c0 = ${br}, ${bc}`, "    if any(g[r0 + i][c0 + j] == d for i in range(2) for j in range(2)):", "        return False"]),
      "    return True",
      `print(" ".join("T" if ok(r, c, d) else "F" for r, c, d in [${p.cands.map((x) => `(${x.join(", ")})`).join(", ")}]))`,
    ].join("\n");
  }
  const java = lang === "java";
  const helper = [
    java ? `    static int[][] g = {${p.g.map((x) => `{${x.join(", ")}}`).join(", ")}};` : `int g[4][4] = {${p.g.map((x) => `{${x.join(", ")}}`).join(", ")}};`,
    `${java ? "    static boolean" : "bool"} ok(int r, int c, int d) {`,
    "        for (int j = 0; j < 4; j++) if (g[r][j] == d) return false;",
    ...(m === "noCol" ? [] : ["        for (int i = 0; i < 4; i++) if (g[i][c] == d) return false;"]),
    ...(m === "noBox" ? [] : [`        int r0 = ${br}, c0 = ${bc};`, "        for (int i = 0; i < 2; i++) for (int j = 0; j < 2; j++) if (g[r0 + i][c0 + j] == d) return false;"]),
    "        return true;",
    "    }",
  ].join("\n");
  const calls = p.cands.map(([r, c, d]) => `(ok(${r}, ${c}, ${d}) ? "T" : "F")`);
  const lines = [java ? `System.out.println(${calls.join(' + " " + ')});` : `std::cout << ${calls.join(' << " " << ')} << std::endl;`];
  return java ? javaProg(lines, helper) : cppProg(lines, helper);
}

export const template: Template = {
  id: "tpl-sudoku-valid",
  version: "1",
  nodeIds: ["algo.bt.maze-sudoku"],
  type: "output",
  subconcepts: ["sudoku-validity", "sudoku-backtrack"],
  languages: LANGS3,
  seeds: 150, // the candidate search succeeds for about a third of the boards
  generate(seed) {
    const r = prng(seed + 6143);
    const difficulty = difficultyOf(seed);
    const full = [[1, 2, 3, 4], [3, 4, 1, 2], [2, 1, 4, 3], [4, 3, 2, 1]];
    const perm = r.shuffle([1, 2, 3, 4]);
    const solved = full.map((row) => row.map((v) => perm[v - 1]));
    const g = solved.map((row) => row.map((v) => (r.chance(0.55) ? v : 0)));
    const empties: [number, number][] = [];
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if (!g[y][x]) empties.push([y, x]);
    if (empties.length < 3) return null;
    const okSim = (y: number, x: number, d: number, m: Mut) => {
      if (g[y].includes(d)) return false;
      if (m !== "noCol" && g.some((row) => row[x] === d)) return false;
      if (m !== "noBox") { const r0 = m === "boxMod" ? (y % 2) * 2 : y - (y % 2), c0 = m === "boxMod" ? (x % 2) * 2 : x - (x % 2); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) if (g[r0 + i][c0 + j] === d) return false; }
      return true;
    };
    // search candidate sets (cell, digit) until every mistake gives a different line
    const pool: [number, number, number][] = empties.flatMap(([y, x]) => [1, 2, 3, 4].map((d) => [y, x, d] as [number, number, number]));
    const k = { easy: 3, medium: 4, hard: 4, exam_plus: 5 }[difficulty];
    let cands: [number, number, number][] | null = null;
    for (let t = 0; t < 60 && !cands; t++) {
      const pick = r.shuffle(pool).slice(0, k);
      const sim = (m: Mut) => pick.map(([y, x, d]) => (okSim(y, x, d, m) ? "T" : "F")).join(" ");
      const truth = sim(null);
      if (new Set((["noBox", "boxMod", "noCol"] as Mut[]).map(sim).filter((o) => o !== truth)).size === 3) cands = pick;
    }
    if (!cands) return null;
    const p: P = { g, cands };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["r - r % 2", "sudoku-validity"], ["def ok", "sudoku-backtrack"], ["ok(int r", "sudoku-backtrack"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `A 4×4 Sudoku (2×2 boxes, 0 = empty): ${g.map((row) => row.join("")).join(" / ")}. A backtracking solver may place digit d at (r, c) only if d is not already in row r, column c, or that cell's 2×2 box. The program prints T or F for (r, c, d) = ${cands.map((x) => `(${x.join(", ")})`).join(", ")}. What is printed?`,
      difficulty,
      watchedVars: ["r", "c", "d"],
      code,
      lineTags,
      mutations: [
        { tag: "sudoku-box-skipped", whyWrong: "This output checks only the row and the column. A digit also may not repeat inside its 2×2 box.", code: mut("noBox") },
        { tag: "sudoku-box-index-wrong", whyWrong: "This output finds the box with r % 2 · 2, which picks the wrong box. The box starts at row r − r % 2 and column c − c % 2.", code: mut("boxMod") },
        { tag: "sudoku-backtrack-misread", whyWrong: "This output skips the column check. Each column must hold every digit once too.", code: mut("noCol") },
      ],
      explain: (answer) => `A placement is legal only when the digit is absent from the row, the column and the box. Output: ${answer}`,
    };
  },
};
