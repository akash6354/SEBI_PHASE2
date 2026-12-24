/**
 * Compute questions on sparse storage: an m×n matrix with t non-zeros. The program prints the numbers stored
 * by a dense array (m·n), a triplet list (3t) and CSR (t values + t column indices + m + 1 row pointers).
 * Wrong options are executed formula mutations: triplets for every entry, a CSR row-pointer array sized by
 * columns, and one row pointer too few.
 */
import { formulaTemplate } from "@/lib/templates/kit";

export const template = formulaTemplate({
  id: "tpl-sparse-storage",
  nodeIds: ["ds.matrix.sparse"],
  type: "compute",
  subconcepts: ["sparse-space-saving", "triplet-representation", "csr-concept"],
  salt: 5527,
  build(r, difficulty) {
    const hi = { easy: 8, medium: 20, hard: 100, exam_plus: 1000 }[difficulty];
    const m = r.int(4, hi);
    let n = r.int(4, hi);
    if (n === m) n += 3;
    const t = r.int(2, Math.max(3, Math.floor((m * n) / 10)));
    return {
      params: { m, n, t },
      vars: [["m", m], ["n", n], ["t", t]],
      outs: [["dense", "m * n"], ["triplet", "3 * t"], ["csr", "2 * t + m + 1"]],
      stem: `A ${m}×${n} matrix has ${t} non-zero entries. The program prints how many numbers are stored by a dense 2D array, by a triplet (row, column, value) list without a header, and by CSR (values, column indices and row pointers). What is printed?`,
      explain: (answer) => `Dense stores all ${m}·${n} entries. Triplets store 3 numbers per non-zero. CSR stores ${t} values, ${t} column indices and ${m} + 1 row pointers. Output: ${answer}`,
      lineTags: [["3 * t", "triplet-representation"], ["2 * t + m + 1", "csr-concept"]],
      mutations: [
        { tag: "sparse-count-all", whyWrong: "This output stores a triplet for every entry, zeros included. Only non-zero entries are stored.", outs: [["dense", "m * n"], ["triplet", "3 * m * n"], ["csr", "2 * t + m + 1"]] },
        { tag: "csr-misread", whyWrong: "This output sizes the row-pointer array by the number of columns. CSR keeps one pointer per row plus one: m + 1.", outs: [["dense", "m * n"], ["triplet", "3 * t"], ["csr", "2 * t + n + 1"]] },
        { tag: "off-by-one-bound", whyWrong: "This output keeps one row pointer per row. CSR needs m + 1 pointers so that row i spans row_ptr[i] … row_ptr[i + 1] − 1, including the last row.", outs: [["dense", "m * n"], ["triplet", "3 * t"], ["csr", "2 * t + m"]] },
      ],
    };
  },
});
