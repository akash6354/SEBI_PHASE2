/**
 * Compute questions on dense vs sparse primary indexes over a sorted file: data blocks = ⌈r / bf⌉; a dense index
 * has one entry per record, a sparse index one entry per data block; index blocks = ⌈entries / ibf⌉.
 * Wrong options are executed formula mutations: floor instead of ceiling, dense and sparse swapped, and the index
 * block count computed with the data blocking factor.
 */
import { formulaTemplate } from "@/lib/templates/kit";

export const template = formulaTemplate({
  id: "tpl-index-entry-counts",
  nodeIds: ["ds.index.dense-sparse"],
  type: "compute",
  subconcepts: ["dense-index", "sparse-index", "index-entries-count"],
  salt: 2417,
  build(r, difficulty) {
    const bf = r.pick([4, 5, 8, 10, 20]), ibf = r.pick([16, 25, 32, 50, 64]);
    const rr = r.int(30, { easy: 200, medium: 600, hard: 1500, exam_plus: 5000 }[difficulty]);
    if (rr % bf === 0 || Math.ceil(rr / bf) % ibf === 0) return null; // rounding must matter
    return {
      params: { rr, bf, ibf },
      vars: [["r", rr], ["bf", bf], ["ibf", ibf]],
      outs: [["dataBlocks", "cdiv(r, bf)"], ["denseBlocks", "cdiv(r, ibf)"], ["sparseBlocks", "cdiv(cdiv(r, bf), ibf)"]],
      stem: `A sorted file has ${rr} records, ${bf} records per block; an index block holds ${ibf} entries. The program prints the number of data blocks, and the number of index blocks for a dense index (one entry per record) and for a sparse index (one entry per data block). What is printed?`,
      explain: (answer) => `Data blocks = ⌈${rr} / ${bf}⌉ = ${Math.ceil(rr / bf)}; dense index = ⌈${rr} / ${ibf}⌉ blocks; sparse index = ⌈${Math.ceil(rr / bf)} / ${ibf}⌉ blocks. Output: ${answer}`,
      lineTags: [["cdiv(r, ibf)", "dense-index"], ["cdiv(cdiv(r, bf), ibf)", "sparse-index"], ["cdiv(r, bf)", "index-entries-count"]],
      mutations: [
        { tag: "index-count-rounding", whyWrong: "This output rounds DOWN. A partly filled block is still a block, so every count is a ceiling.", outs: [["dataBlocks", "r / bf"], ["denseBlocks", "r / ibf"], ["sparseBlocks", "(r / bf) / ibf"]] },
        { tag: "sparse-dense-confused", whyWrong: "This output swaps the two: a DENSE index has an entry for every record, a SPARSE index one per data block.", outs: [["dataBlocks", "cdiv(r, bf)"], ["denseBlocks", "cdiv(cdiv(r, bf), ibf)"], ["sparseBlocks", "cdiv(r, ibf)"]] },
        { tag: "index-entry-size-wrong", whyWrong: `This output packs index entries ${bf} per block, like data records. Index entries are small: ${ibf} fit in a block.`, outs: [["dataBlocks", "cdiv(r, bf)"], ["denseBlocks", "cdiv(r, bf)"], ["sparseBlocks", "cdiv(cdiv(r, bf), bf)"]] },
      ],
    };
  },
});
