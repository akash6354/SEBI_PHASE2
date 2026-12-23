/**
 * Compute questions on 2-D array addresses with lower bounds: A[L1..U1][L2..U2], element size w, base B.
 * Row-major: B + ((i − L1)·cols + (j − L2))·w; column-major: B + ((j − L2)·rows + (i − L1))·w, where
 * rows = U1 − L1 + 1 and cols = U2 − L2 + 1. Wrong options are executed formula mutations: the two orders
 * swapped, the lower bounds ignored, the row length taken as U2 − L2 (one short), and the element size forgotten.
 */
import { formulaTemplate } from "@/lib/templates/kit";

export const template = formulaTemplate({
  id: "tpl-address-2d",
  nodeIds: ["ds.index.address"],
  type: "compute",
  subconcepts: ["address-1d", "lower-bound-offset", "element-size"],
  salt: 1409,
  build(r, difficulty) {
    const L1 = difficulty === "easy" ? 0 : r.pick([1, 2, -1, 5]), L2 = difficulty === "easy" ? 0 : r.pick([1, 0, 3, -2]);
    const rows = r.int(3, 8), cols = r.int(3, 9);
    const U1 = L1 + rows - 1, U2 = L2 + cols - 1;
    const i = L1 + r.int(1, rows - 1), j = L2 + r.int(1, cols - 1);
    const B = r.int(10, 99) * 10, w = r.pick([2, 4, 8]);
    const row = "B + ((i - L1) * (U2 - L2 + 1) + (j - L2)) * w";
    const col = "B + ((j - L2) * (U1 - L1 + 1) + (i - L1)) * w";
    return {
      params: { L1, U1, L2, U2, i, j, B, w },
      vars: [["B", B], ["w", w], ["L1", L1], ["U1", U1], ["L2", L2], ["U2", U2], ["i", i], ["j", j]],
      outs: [["rowMajor", row], ["colMajor", col]],
      stem: `A[${L1}..${U1}][${L2}..${U2}] starts at address ${B}, ${w} bytes per element. The program prints the address of A[${i}][${j}] in row-major and in column-major order. What is printed?`,
      explain: (answer) => `rows = ${rows}, cols = ${cols}. Row-major skips ${i - L1} full rows of ${cols} plus ${j - L2}; column-major skips ${j - L2} full columns of ${rows} plus ${i - L1}. Output: ${answer}`,
      lineTags: [["(i - L1) * (U2 - L2 + 1)", "address-1d"], ["- L2", "lower-bound-offset"], ["* w", "element-size"]],
      mutations: [
        { tag: "row-col-swapped", whyWrong: "This output swaps the two layouts. Row-major stores each row contiguously, so whole ROWS are skipped first; column-major skips whole columns.", outs: [["rowMajor", col], ["colMajor", row]] },
        { tag: "lower-bound-ignored", whyWrong: "This output uses i and j as if both indices started at 0. Subtract the lower bounds first.", outs: [["rowMajor", "B + (i * (U2 - L2 + 1) + j) * w"], ["colMajor", "B + (j * (U1 - L1 + 1) + i) * w"]] },
        { tag: "address-off-by-one", whyWrong: "This output takes the row length as U2 − L2 (and the column length as U1 − L1). An index range L..U has U − L + 1 elements.", outs: [["rowMajor", "B + ((i - L1) * (U2 - L2) + (j - L2)) * w"], ["colMajor", "B + ((j - L2) * (U1 - L1) + (i - L1)) * w"]] },
        { tag: "address-size-forgotten", whyWrong: `This output counts elements but not bytes; each element takes ${w} bytes.`, outs: [["rowMajor", "B + (i - L1) * (U2 - L2 + 1) + (j - L2)"], ["colMajor", "B + (j - L2) * (U1 - L1 + 1) + (i - L1)"]] },
      ],
    };
  },
});
