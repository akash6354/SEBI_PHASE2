/**
 * Compute questions on a multilevel index built over a dense first level: level 1 has one entry per record, so
 * ⌈r / ibf⌉ blocks; each higher level indexes the blocks of the level below: ⌈blocks / ibf⌉; the top level fits
 * in one block. The program prints the block counts of the three levels and their total. Wrong options are
 * executed formula mutations: floors instead of ceilings, the first level made sparse (one entry per data block),
 * and the top level left out of the total.
 */
import { formulaTemplate } from "@/lib/templates/kit";

export const template = formulaTemplate({
  id: "tpl-multilevel-index",
  nodeIds: ["ds.index.dense-sparse"],
  type: "compute",
  subconcepts: ["multilevel-index", "dense-index", "index-entries-count"],
  salt: 2531,
  build(r, difficulty) {
    const ibf = r.pick([10, 16, 20, 25]), bf = r.pick([4, 5, 8]);
    const rr = r.int(ibf * ibf + 1, ibf * ibf * ibf); // three levels, the last one fitting in a block
    if (rr % ibf === 0 || Math.ceil(rr / ibf) % ibf === 0) return null;
    void difficulty;
    const l1 = "cdiv(r, ibf)", l2 = "cdiv(cdiv(r, ibf), ibf)", l3 = "cdiv(cdiv(cdiv(r, ibf), ibf), ibf)";
    return {
      params: { rr, ibf, bf },
      vars: [["r", rr], ["ibf", ibf], ["bf", bf]],
      outs: [["level1", l1], ["level2", l2], ["level3", l3], ["total", `${l1} + ${l2} + ${l3}`]],
      stem: `A file has ${rr} records (${bf} per block). A multilevel index starts with a dense first level (one entry per record); ${ibf} index entries fit in a block, and each higher level has one entry per block of the level below. The program prints the blocks in levels 1, 2 and 3 and the total. What is printed?`,
      explain: (answer) => `Level 1: ⌈${rr}/${ibf}⌉ blocks; each next level divides by ${ibf} again, rounding up, until one block remains. Output: ${answer}`,
      lineTags: [["cdiv(r, ibf)", "dense-index"], ["cdiv(cdiv(r, ibf), ibf)", "multilevel-index"]],
      mutations: [
        { tag: "index-count-rounding", whyWrong: "This output rounds down. A partly filled index block is still a block, so each level is a ceiling.", outs: [["level1", "r / ibf"], ["level2", "r / ibf / ibf"], ["level3", "r / ibf / ibf / ibf"], ["total", "r / ibf + r / ibf / ibf + r / ibf / ibf / ibf"]] },
        { tag: "sparse-dense-confused", whyWrong: "This output builds level 1 with one entry per DATA BLOCK (sparse). Here the first level is dense: one entry per record.", outs: [["level1", "cdiv(cdiv(r, bf), ibf)"], ["level2", "cdiv(cdiv(cdiv(r, bf), ibf), ibf)"], ["level3", "cdiv(cdiv(cdiv(cdiv(r, bf), ibf), ibf), ibf)"], ["total", "cdiv(cdiv(r, bf), ibf) + cdiv(cdiv(cdiv(r, bf), ibf), ibf) + cdiv(cdiv(cdiv(cdiv(r, bf), ibf), ibf), ibf)"]] },
        { tag: "multilevel-miscount", whyWrong: "This total leaves out the top level. Every level, including the single top block, is part of the index.", outs: [["level1", l1], ["level2", l2], ["level3", l3], ["total", `${l1} + ${l2}`]] },
      ],
    };
  },
});
