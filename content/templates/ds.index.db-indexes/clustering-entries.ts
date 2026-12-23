/**
 * Compute questions on index sizes for three kinds of single-level index on a table of r records (bf per block)
 * whose key has d distinct values: a primary index (sparse, one entry per data block), a clustering index on a
 * non-key ordering field (one entry per DISTINCT value), and a secondary index on a key (dense, one entry per
 * record); ibf entries fit in an index block. Wrong options are executed formula mutations: the primary index
 * made dense, the clustering index given one entry per record, and floors instead of ceilings.
 */
import { formulaTemplate } from "@/lib/templates/kit";

export const template = formulaTemplate({
  id: "tpl-clustering-entries",
  nodeIds: ["ds.index.db-indexes"],
  type: "compute",
  subconcepts: ["primary-index", "secondary-index", "clustered-index"],
  salt: 5281,
  build(r, difficulty) {
    const bf = r.pick([5, 10, 20]), ibf = r.pick([25, 40, 50, 100]);
    const rr = r.int(300, { easy: 2000, medium: 6000, hard: 20000, exam_plus: 60000 }[difficulty]);
    const d = r.int(20, Math.floor(rr / 3));
    if (rr % bf === 0 || d % ibf === 0 || rr % ibf === 0) return null;
    return {
      params: { rr, bf, ibf, d },
      vars: [["r", rr], ["bf", bf], ["ibf", ibf], ["d", d]],
      outs: [["primary", "cdiv(cdiv(r, bf), ibf)"], ["clustering", "cdiv(d, ibf)"], ["secondary", "cdiv(r, ibf)"]],
      stem: `A table has ${rr} records, ${bf} per block; an index block holds ${ibf} entries. The ordering field has ${d} distinct values. The program prints the index blocks of a primary index (one entry per data block), a clustering index (one entry per distinct value) and a secondary index on a key (one entry per record). What is printed?`,
      explain: (answer) => `Primary: ⌈⌈${rr}/${bf}⌉/${ibf}⌉; clustering: ⌈${d}/${ibf}⌉; secondary: ⌈${rr}/${ibf}⌉. Output: ${answer}`,
      lineTags: [["cdiv(cdiv(r, bf), ibf)", "primary-index"], ["cdiv(d, ibf)", "clustered-index"], ["cdiv(r, ibf)", "secondary-index"]],
      mutations: [
        { tag: "primary-secondary-confused", whyWrong: "This output gives the primary index one entry per record. A primary index on the ordering key is sparse: one entry per data block.", outs: [["primary", "cdiv(r, ibf)"], ["clustering", "cdiv(d, ibf)"], ["secondary", "cdiv(r, ibf)"]] },
        { tag: "dense-sparse-confused", whyWrong: "This output gives the clustering index one entry per record. It has one entry per distinct value of the clustering field.", outs: [["primary", "cdiv(cdiv(r, bf), ibf)"], ["clustering", "cdiv(r, ibf)"], ["secondary", "cdiv(r, ibf)"]] },
        { tag: "index-count-rounding", whyWrong: "This output rounds down. Every partly filled block still counts, so each count is a ceiling.", outs: [["primary", "r / bf / ibf"], ["clustering", "d / ibf"], ["secondary", "r / ibf"]] },
      ],
    };
  },
});
