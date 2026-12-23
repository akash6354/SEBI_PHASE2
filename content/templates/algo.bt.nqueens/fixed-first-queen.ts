/**
 * Output questions on N-Queens with the row-0 queen fixed in column f. Rows are filled top to bottom; a column
 * is safe when no earlier queen shares it or either diagonal (|dr| == |dc|). The program prints the number of
 * solutions and the first one found (columns per row), or "none".
 * Wrong options are executed mutations: diagonals not checked, only the "\" diagonal checked, and the last
 * solution reported instead of the first.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "noDiag" | "oneDiag" | "lastSol";
type P = { n: number; f: number };

function program(lang: Lang, p: P, m: Mut): string {
  const diag = m === "noDiag" ? "false" : m === "oneDiag" ? "q[r] - c == r - row" : "abs(q[r] - c) == row - r";
  const keep = m === "lastSol" ? "true" : "count == 1";
  if (lang === "python") {
    const pdiag = diag.replace("abs(", "abs(");
    return [
      `n = ${p.n}`,
      `q = [${p.f}] + [-1] * (n - 1)`,
      "count, first = 0, None",
      "def safe(row, c):",
      "    for r in range(row):",
      `        if q[r] == c or ${pdiag === "false" ? "False" : pdiag}:`,
      "            return False",
      "    return True",
      "def place(row):",
      "    global count, first",
      "    if row == n:",
      "        count += 1",
      `        if ${keep === "true" ? "True" : keep}:`,
      '            first = "".join(map(str, q))',
      "        return",
      "    for c in range(n):",
      "        if safe(row, c):",
      "            q[row] = c",
      "            place(row + 1)",
      "place(1)",
      'print(count, first if first else "none")',
    ].join("\n");
  }
  const java = lang === "java";
  const ind = java ? "    " : "";
  const st = java ? "static " : "";
  const d = diag.replace("abs(", java ? "Math.abs(" : "std::abs(");
  const fn = [
    java ? `${ind}static int n = ${p.n}, count = 0;` : `int n = ${p.n}, count = 0;`,
    java ? `${ind}static int[] q = new int[${p.n}];` : `int q[${p.n}];`,
    java ? `${ind}static String first = "none";` : 'std::string first = "none";',
    `${ind}${st}${java ? "boolean" : "bool"} safe(int row, int c) {`,
    `${ind}    for (int r = 0; r < row; r++) if (q[r] == c || ${d}) return false;`,
    `${ind}    return true;`,
    `${ind}}`,
    `${ind}${st}void place(int row) {`,
    `${ind}    if (row == n) {`,
    `${ind}        count++;`,
    java ? `${ind}        if (${keep}) { StringBuilder b = new StringBuilder(); for (int x : q) b.append(x); first = b.toString(); }` : `        if (${keep}) { first = ""; for (int x : q) first += std::to_string(x); }`,
    `${ind}        return;`,
    `${ind}    }`,
    `${ind}    for (int c = 0; c < n; c++) if (safe(row, c)) { q[row] = c; place(row + 1); }`,
    `${ind}}`,
  ].join("\n");
  const lines = [`q[0] = ${p.f};`, "place(1);", java ? 'System.out.println(count + " " + first);' : 'std::cout << count << " " << first << std::endl;'];
  return java ? javaProg(lines, fn) : cppProg(lines, fn, "#include <cstdlib>\n#include <iostream>\n#include <string>");
}

export const template: Template = {
  id: "tpl-nqueens-fixed",
  version: "1",
  nodeIds: ["algo.bt.nqueens"],
  type: "output",
  subconcepts: ["nqueens-safety-check", "nqueens-diagonals", "nqueens-solution-count", "nqueens-first-solution"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 9733);
    const difficulty = difficultyOf(seed);
    const n = { easy: 5, medium: 6, hard: 7, exam_plus: 8 }[difficulty];
    const f = r.int(0, n - 1);
    // at least two solutions, so "first" and "last" differ
    const q = [f];
    let count = 0;
    const place = (row: number) => {
      if (row === n) { count++; return; }
      for (let c = 0; c < n; c++) if (q.every((qc, rr) => qc !== c && Math.abs(qc - c) !== row - rr)) { q[row] = c; place(row + 1); q.length = row; }
    };
    place(1);
    if (count < 2) return null;
    const p: P = { n, f };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["q[r] == c", "nqueens-safety-check"], ["abs(q[r] - c)", "nqueens-diagonals"], ["count += 1", "nqueens-solution-count"], ["count++", "nqueens-solution-count"], ["count == 1", "nqueens-first-solution"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `${n}-Queens with the row-0 queen fixed in column ${f}. Rows 1..${n - 1} are filled top to bottom, trying columns left to right; a square is safe when no earlier queen shares its column or a diagonal. The program prints the number of solutions and the first one (the column of each row), or "none". What is printed?`,
      difficulty,
      watchedVars: ["row", "q", "count"],
      code,
      lineTags,
      mutations: [
        { tag: "nqueens-diagonal-ignored", whyWrong: "This output checks columns only, so queens may attack along diagonals; that counts arrangements of distinct columns, not solutions.", code: mut("noDiag") },
        { tag: "nqueens-anti-diagonal-missed", whyWrong: "This output checks only one diagonal direction. A queen attacks along both diagonals, so |row difference| == |column difference| must be tested.", code: mut("oneDiag") },
        { tag: "nqueens-first-wrong", whyWrong: "This output reports the LAST solution found. Searching columns left to right, the first solution reached is the one with the smallest column in the earliest differing row.", code: mut("lastSol") },
      ],
      explain: (answer) => `With row 0 fixed at column ${f}, the search places one queen per row, skipping squares that share a column or diagonal with an earlier queen. Output: ${answer}`,
    };
  },
};
