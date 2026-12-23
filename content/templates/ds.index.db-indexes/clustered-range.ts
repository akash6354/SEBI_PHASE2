/**
 * Compute questions on block accesses for a range query returning k rows through a B+ tree index of x levels:
 * clustered (rows stored in key order) → x + ⌈k / bf⌉ data blocks; non-clustered (rows scattered) → x + k
 * (worst case, one block per row). Wrong options are executed formula mutations: the index levels left out,
 * the non-clustered case costed like the clustered one, and the clustered case costed one block per row.
 */
import { formulaTemplate } from "@/lib/templates/kit";

export const template = formulaTemplate({
  id: "tpl-clustered-range",
  nodeIds: ["ds.index.db-indexes"],
  type: "compute",
  subconcepts: ["clustered-index", "non-clustered-index"],
  salt: 5171,
  build(r, difficulty) {
    const x = r.int(2, 4), bf = r.pick([10, 20, 25, 40]);
    const k = r.int(bf + 1, { easy: 3, medium: 6, hard: 10, exam_plus: 20 }[difficulty] * bf);
    if (k % bf === 0) return null;
    return {
      params: { x, bf, k },
      vars: [["x", x], ["bf", bf], ["k", k]],
      outs: [["clustered", "x + cdiv(k, bf)"], ["nonClustered", "x + k"]],
      stem: `A range query returns ${k} rows. The table stores ${bf} rows per block and the index is a B+ tree with ${x} levels. The program prints the block accesses (worst case) through a clustered index and through a non-clustered index. What is printed?`,
      explain: (answer) => `Both read ${x} index levels. Clustered: the ${k} rows are contiguous, ⌈${k}/${bf}⌉ blocks. Non-clustered: each row may be in a different block, ${k} blocks. Output: ${answer}`,
      lineTags: [["x + cdiv(k, bf)", "clustered-index"], ["x + k", "non-clustered-index"]],
      mutations: [
        { tag: "index-block-access-wrong", whyWrong: `This output leaves out the ${x} index levels that must be read to find the first matching row.`, outs: [["clustered", "cdiv(k, bf)"], ["nonClustered", "k"]] },
        { tag: "index-cost-ignored", whyWrong: "This output costs the non-clustered index like the clustered one. Without key order on disk, matching rows are scattered over up to k blocks.", outs: [["clustered", "x + cdiv(k, bf)"], ["nonClustered", "x + cdiv(k, bf)"]] },
        { tag: "clustered-rows-scattered", whyWrong: `This output reads one block per row even with a clustered index. Clustered rows are stored in key order, ${bf} to a block.`, outs: [["clustered", "x + k"], ["nonClustered", "x + k"]] },
      ],
    };
  },
});
