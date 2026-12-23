/**
 * Output questions on N-Queens solution counts and search effort: place(row) tries every column and recurses only
 * when the square is safe; every call to place is counted. The program prints the number of solutions and the
 * number of calls. Wrong options are executed mutations: recursing into unsafe squares too and checking only at
 * the end (no pruning), counting a solution at row n − 1 instead of row n, and skipping the column check.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "noPrune" | "earlyCount" | "noColCheck";
type P = { n: number; f: number }; // row 0 tries only columns 0..f-1

function program(lang: Lang, p: P, m: Mut): string {
  const colTest = m === "noColCheck" ? "" : "q[r] == c or ";
  const goal = m === "earlyCount" ? "n - 1" : "n";
  if (lang === "python") {
    return [
      `n = ${p.n}`,
      "q = [0] * n",
      "sols = calls = 0",
      "def safe(row, c):",
      `    return not any(${colTest}abs(q[r] - c) == row - r for r in range(row))`,
      "def place(row):",
      "    global sols, calls",
      "    calls += 1",
      `    if row == ${goal}:`,
      ...(m === "noPrune" ? ["        if all(safe(r, q[r]) for r in range(n)):", "            sols += 1"] : ["        sols += 1"]),
      "        return",
      `    for c in range(n if row else ${p.f}):`,
      ...(m === "noPrune" ? ["        q[row] = c", "        place(row + 1)"] : ["        if safe(row, c):", "            q[row] = c", "            place(row + 1)"]),
      "place(0)",
      "print(sols, calls)",
    ].join("\n");
  }
  const java = lang === "java";
  const st = java ? "    static " : "";
  const abs = java ? "Math.abs" : "std::abs";
  const helper = [
    `${st}int n = ${p.n}, sols = 0, calls = 0;`,
    java ? `    static int[] q = new int[${p.n}];` : `int q[${p.n}];`,
    `${st}${java ? "boolean" : "bool"} safe(int row, int c) { for (int r = 0; r < row; r++) if (${colTest.replace(" or ", " || ")}${abs}(q[r] - c) == row - r) return false; return true; }`,
    `${st}void place(int row) {`,
    "        calls++;",
    `        if (row == ${goal}) { ${m === "noPrune" ? "bool all = true; for (int r = 0; r < n; r++) if (!safe(r, q[r])) all = false; if (all) sols++;".replace("bool", java ? "boolean" : "bool") : "sols++;"} return; }`,
    `        for (int c = 0; c < (row > 0 ? n : ${p.f}); c++) ${m === "noPrune" ? "{ q[row] = c; place(row + 1); }" : "if (safe(row, c)) { q[row] = c; place(row + 1); }"}`,
    "    }",
  ].join("\n");
  const lines = ["place(0);", java ? 'System.out.println(sols + " " + calls);' : 'std::cout << sols << " " << calls << std::endl;'];
  return java ? javaProg(lines, helper) : cppProg(lines, helper, "#include <cstdlib>\n#include <iostream>");
}

export const template: Template = {
  id: "tpl-nqueens-calls",
  version: "1",
  nodeIds: ["algo.bt.nqueens"],
  type: "output",
  subconcepts: ["nqueens-solution-count", "nqueens-safety-check"],
  languages: LANGS3,
  seeds: 120, // only (n, f) pairs vary, about 18 of them
  generate(seed) {
    const difficulty = difficultyOf(seed);
    const n = { easy: 4, medium: 5, hard: 6, exam_plus: 6 }[difficulty] + (seed % 3 === 0 && difficulty !== "easy" ? -1 : 0);
    const r = prng(seed + 7741);
    const p: P = { n, f: r.int(1, n) };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["sols += 1", "nqueens-solution-count"], ["sols++", "nqueens-solution-count"], ["abs(q[r] - c) == row - r", "nqueens-safety-check"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `${n}-Queens by backtracking: place(row) counts itself, records a solution when row == ${n}, and otherwise tries each column (row 0 only columns 0..${p.f - 1}), recursing only when the square is safe (no earlier queen in the same column or diagonal). What does the program print for the number of solutions and the number of calls?`,
      difficulty,
      watchedVars: ["row", "sols", "calls"],
      code,
      lineTags,
      mutations: [
        { tag: "pruning-ignored", whyWrong: "This output recurses into every column and checks only complete boards. The solutions are the same, but pruning unsafe squares early is what keeps the number of calls small.", code: mut("noPrune") },
        { tag: "nqueens-count-wrong", whyWrong: `This output counts a solution at row ${n - 1}, before the last queen is placed. A solution needs all ${n} rows filled.`, code: mut("earlyCount") },
        { tag: "nqueens-row-check-needed", whyWrong: "This output skips the column test and checks only diagonals, so two queens can share a column.", code: mut("noColCheck") },
      ],
      explain: (answer) => `Only safe squares are explored, so the call count is the number of nodes in the pruned search tree. Output: ${answer}`,
    };
  },
};
