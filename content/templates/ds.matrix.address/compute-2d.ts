/**
 * Compute questions on 2D address calculation with non-zero lower bounds: A[lr..ur][lc..uc] of w-byte elements
 * at base B. The program prints the address of A[i][j] in row-major and column-major order. Wrong options are
 * executed formula mutations: the two orders swapped, lower bounds ignored, element size ignored, and the
 * wrong dimension used as the stride.
 */
import { formulaTemplate } from "@/lib/templates/kit";

export const template = formulaTemplate({
  id: "tpl-matrix-address-2d",
  nodeIds: ["ds.matrix.address"],
  type: "compute",
  subconcepts: ["row-major-address", "column-major-address", "address-nonzero-lower-bound"],
  salt: 8123,
  build(r, difficulty) {
    const R = r.int(3, { easy: 5, medium: 7, hard: 9, exam_plus: 12 }[difficulty]);
    let C = r.int(3, { easy: 5, medium: 7, hard: 9, exam_plus: 12 }[difficulty]);
    if (C === R) C += 1;
    const lr = r.int(1, difficulty === "easy" ? 1 : 5);
    const lc = r.int(1, difficulty === "easy" ? 1 : 5);
    const w = r.pick([2, 4, 8]);
    const B = 100 * r.int(5, 40);
    const i = lr + r.int(1, R - 1);
    const j = lc + r.int(1, C - 1);
    const row = "B + ((i - lr) * C + (j - lc)) * w";
    const col = "B + ((j - lc) * R + (i - lr)) * w";
    return {
      params: { B, w, lr, lc, R, C, i, j },
      vars: [["B", B], ["w", w], ["lr", lr], ["lc", lc], ["R", R], ["C", C], ["i", i], ["j", j]],
      outs: [["rowMajor", row], ["colMajor", col]],
      stem: `A 2D array A[${lr}..${lr + R - 1}][${lc}..${lc + C - 1}] (${R} rows, ${C} columns) of ${w}-byte elements starts at address ${B}. The program prints the address of A[${i}][${j}] in row-major and in column-major order. What is printed?`,
      explain: (answer) => `Row-major skips (i − lr) whole rows of ${C} elements, then (j − lc) elements; column-major skips (j − lc) whole columns of ${R} elements, then (i − lr). Multiply by ${w} bytes and add ${B}. Output: ${answer}`,
      lineTags: [["i - lr) * C", "row-major-address"], ["j - lc) * R", "column-major-address"]],
      mutations: [
        { tag: "row-col-major-swapped", whyWrong: "This output swaps the two formulas: row-major multiplies the ROW offset by the number of columns.", outs: [["rowMajor", col], ["colMajor", row]] },
        { tag: "address-lower-bound-ignored", whyWrong: `This output uses i and j directly. With lower bounds ${lr} and ${lc}, the offsets are i − ${lr} and j − ${lc}.`, outs: [["rowMajor", "B + (i * C + j) * w"], ["colMajor", "B + (j * R + i) * w"]] },
        { tag: "address-size-ignored", whyWrong: `This output counts elements, not bytes. Each element takes ${w} bytes, so the offset is multiplied by ${w}.`, outs: [["rowMajor", "B + (i - lr) * C + (j - lc)"], ["colMajor", "B + (j - lc) * R + (i - lr)"]] },
        { tag: "address-wrong-dimension", whyWrong: "This output strides by the wrong dimension. Row-major skips whole rows of C elements; column-major skips whole columns of R elements.", outs: [["rowMajor", "B + ((i - lr) * R + (j - lc)) * w"], ["colMajor", "B + ((j - lc) * C + (i - lr)) * w"]] },
      ],
    };
  },
});
