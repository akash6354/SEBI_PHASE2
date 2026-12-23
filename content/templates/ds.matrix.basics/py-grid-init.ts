/**
 * Output questions (Python) on creating a 2-D grid. [[0] * c] * r repeats ONE row object r times, so writing to
 * one cell changes that column in every row; [[0] * c for _ in range(r)] builds r separate rows. Both grids get
 * the same writes; the program prints both and the column sums of the first. Wrong options are executed
 * mutations: the shared-row grid treated as independent, the comprehension grid treated as shared too, and the
 * row and column of each write swapped.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { MEDIUM_SEEDS, difficultyOf } from "@/lib/templates/kit";

type Mut = null | "sharedFixed" | "compShared" | "swapRC";
type P = { r: number; c: number; writes: [number, number, number][] };

function program(p: P, m: Mut): string {
  const g1 = m === "sharedFixed" ? `[[0] * ${p.c} for _ in range(${p.r})]` : `[[0] * ${p.c}] * ${p.r}`;
  const g2 = m === "compShared" ? `[[0] * ${p.c}] * ${p.r}` : `[[0] * ${p.c} for _ in range(${p.r})]`;
  const w = (g: string) => p.writes.map(([i, j, v]) => (m === "swapRC" ? `${g}[${j}][${i}] = ${v}` : `${g}[${i}][${j}] = ${v}`));
  return [`a = ${g1}`, `b = ${g2}`, ...w("a"), ...w("b"), "print(a, b, [sum(col) for col in zip(*a)])"].join("\n");
}

export const template: Template = {
  id: "tpl-py-grid-init",
  version: "1",
  nodeIds: ["ds.matrix.basics"],
  type: "output",
  subconcepts: ["matrix-init", "matrix-indexing"],
  languages: ["python"],
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 4889);
    const difficulty = difficultyOf(seed);
    const R = difficulty === "easy" ? 2 : 3, C = 3;
    const writes: [number, number, number][] = Array.from({ length: difficulty === "exam_plus" ? 3 : 2 }, () => [r.int(0, Math.min(R, C) - 1), r.int(0, Math.min(R, C) - 1), r.int(1, 9)]);
    if (writes.every(([i, j]) => i === j)) return null; // swapped indices must matter
    const p: P = { r: R, c: C, writes };
    const code = { python: program(p, null) };
    const lineTags = { python: tagLines(code.python, [[`] * ${R}`, "matrix-init"], ["for _ in range", "matrix-init"], ["a[", "matrix-indexing"]]) };
    const mut = (m: Mut) => ({ python: program(p, m) });
    return {
      params: p,
      stem: `a = [[0] * ${C}] * ${R} and b = [[0] * ${C} for _ in range(${R})]. Both receive the writes ${writes.map(([i, j, v]) => `[${i}][${j}] = ${v}`).join(", ")}. What does print(a, b, [sum(col) for col in zip(*a)]) show?`,
      difficulty,
      watchedVars: ["a", "b"],
      code,
      lineTags,
      mutations: [
        { tag: "jagged-assumed-rectangular", whyWrong: "This output treats a's rows as separate lists. [[0] * c] * r puts the SAME row object in every position, so a write to a[i][j] shows in every row.", code: mut("sharedFixed") },
        { tag: "aliasing-vs-copy", whyWrong: "This output lets b's rows share too. The comprehension runs [0] * c afresh for each row, so b's rows are independent.", code: mut("compShared") },
        { tag: "row-col-swapped", whyWrong: "This output writes to [j][i]. The first index picks the row, the second the column.", code: mut("swapRC") },
      ],
      explain: (answer) => `In a, all ${R} rows are one list, so every write lands in "each" row; b has ${R} distinct rows. Output: ${answer}`,
    };
  },
};
