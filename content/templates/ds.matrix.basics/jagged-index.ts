/**
 * Output questions on 2-D array basics with a jagged last row: m[i][j] is row i, column j; row sums loop over
 * each row's own length; the program prints m[i][j], the sum of row i, the sum of column j over the rows that
 * have one, and every row's length.
 * Wrong options are executed mutations: indices swapped (m[j][i]), 1-based indices (m[i-1][j-1]), a column sum
 * that walks row j instead, and the modelled belief that every row has the first row's length.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg, literal } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "swapIdx" | "oneBased" | "colAsRow";
type P = { m: number[][]; i: number; j: number };

function program(lang: Lang, p: P, mu: Mut): string {
  const at = mu === "swapIdx" ? "m[j][i]" : mu === "oneBased" ? "m[i - 1][j - 1]" : "m[i][j]";
  if (lang === "python") {
    const col = mu === "colAsRow" ? "sum(m[j])" : "sum(row[j] for row in m if j < len(row))";
    return [
      `m = [${p.m.map((r) => `[${r.join(", ")}]`).join(", ")}]`,
      `i, j = ${p.i}, ${p.j}`,
      `print(${at}, sum(m[i]), ${col}, ",".join(str(len(row)) for row in m))`,
    ].join("\n");
  }
  const java = lang === "java";
  const len = (x: string) => (java ? `${x}.length` : `(int) ${x}.size()`);
  const colLoop = mu === "colAsRow"
    ? `for (int c = 0; c < ${len("m[j]")}; c++) col += m[j][c];`
    : `for (int r = 0; r < ${len("m")}; r++) if (j < ${len("m[r]")}) col += m[r][j];`;
  const lines = [
    java ? `int[][] m = {${p.m.map((r) => `{${r.join(", ")}}`).join(", ")}};` : `std::vector<std::vector<int>> m = {${p.m.map((r) => `{${r.join(", ")}}`).join(", ")}};`,
    `int i = ${p.i}, j = ${p.j}, rowSum = 0, col = 0;`,
    `for (int c = 0; c < ${len("m[i]")}; c++) rowSum += m[i][c];`,
    colLoop,
    java ? "StringBuilder lens = new StringBuilder();" : "std::string lens;",
    `for (int r = 0; r < ${len("m")}; r++) ${java ? 'lens.append(r > 0 ? "," : "").append(m[r].length);' : 'lens += (r > 0 ? "," : "") + std::to_string(m[r].size());'}`,
    java ? `System.out.println(${at} + " " + rowSum + " " + col + " " + lens);` : `std::cout << ${at} << " " << rowSum << " " << col << " " << lens << std::endl;`,
  ];
  return java ? javaProg(lines) : cppProg(lines, "", "#include <iostream>\n#include <string>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-jagged-index",
  version: "1",
  nodeIds: ["ds.matrix.basics"],
  type: "output",
  subconcepts: ["matrix-indexing", "row-col-loops", "jagged-arrays"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 2969);
    const difficulty = difficultyOf(seed);
    const R = { easy: 3, medium: 3, hard: 4, exam_plus: 4 }[difficulty];
    const C = { easy: 3, medium: 4, hard: 4, exam_plus: 5 }[difficulty];
    const m = Array.from({ length: R }, () => Array.from({ length: C }, () => r.int(1, 9)));
    m[R - 1] = m[R - 1].slice(0, r.int(1, C - 1)); // jagged last row
    const i = r.int(1, R - 2), j = r.int(1, Math.min(R - 1, C - 1));
    if (j >= m[i].length || i >= m[j].length) return null; // the swapped index must exist too
    const p: P = { m, i, j };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["m[i][j]", "matrix-indexing"], ["j < len(row)", "row-col-loops"], ["if (j <", "row-col-loops"], ["len(row)", "jagged-arrays"], [".length);", "jagged-arrays"], [".size());", "jagged-arrays"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, mm)]));
    const rowSum = m[i].reduce((a, b) => a + b, 0);
    const col = m.reduce((s, row) => s + (j < row.length ? row[j] : 0), 0);
    return {
      params: p,
      stem: `m = [${m.map((x) => `[${x.join(", ")}]`).join(", ")}] (the last row is shorter). With i = ${i} and j = ${j}, the program prints m[i][j], the sum of row i, the sum of column j over the rows long enough to have one, and each row's length. What is printed?`,
      difficulty,
      watchedVars: ["m", "i", "j"],
      code,
      lineTags,
      mutations: [
        { tag: "row-col-swapped", whyWrong: `This output reads m[j][i]. The first index is the row: m[${i}][${j}] is row ${i}, column ${j}.`, code: mut("swapIdx") },
        { tag: "zero-vs-one-indexing", whyWrong: "This output treats i and j as 1-based. Rows and columns are numbered from 0.", code: mut("oneBased") },
        { tag: "row-col-loop-swapped", whyWrong: `This 'column sum' adds up row ${j}. A column sum takes element j from every row.`, code: mut("colAsRow") },
        { tag: "jagged-assumed-rectangular", whyWrong: `This output gives every row the first row's length. Rows of a 2-D list/array can differ in length; the last row has only ${m[R - 1].length}.`, code: Object.fromEntries(LANGS3.map((l) => [l, literal(l, `${m[i][j]} ${rowSum} ${col} ${m.map(() => C).join(",")}`)])) },
      ],
      explain: (answer) => `m[${i}][${j}] = ${m[i][j]}; row ${i} sums to ${rowSum}; column ${j} sums to ${col} over the rows that reach it. Output: ${answer}`,
    };
  },
};
