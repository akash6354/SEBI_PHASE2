/**
 * Compute questions on block accesses for an equality lookup: a full scan of an unsorted file reads up to b blocks
 * (b worst case, ⌈b / 2⌉ on average for a key that exists once); binary search on a sorted file reads ⌈log2 b⌉;
 * a single-level index costs ⌈log2 ib⌉ (binary search on the index blocks) + 1 data block.
 * Wrong options are executed formula mutations: the data-block access left out, binary search costed as b / 2,
 * and the scan counted in records instead of blocks.
 */
import { formulaTemplate } from "@/lib/templates/kit";

export const template = formulaTemplate({
  id: "tpl-lookup-block-accesses",
  nodeIds: ["ds.index.lookup-cost"],
  type: "compute",
  subconcepts: ["full-scan-vs-index", "block-access-count"],
  salt: 3163,
  build(r, difficulty) {
    const bf = r.pick([5, 10, 20, 25]);
    const b = r.int(20, { easy: 120, medium: 500, hard: 2000, exam_plus: 8000 }[difficulty]);
    const ib = r.int(2, Math.max(3, Math.floor(b / 20)));
    return {
      params: { b, bf, ib },
      vars: [["b", b], ["bf", bf], ["ib", ib]],
      outs: [["scanWorst", "b"], ["scanAvg", "cdiv(b, 2)"], ["binary", "clog2(b)"], ["index", "clog2(ib) + 1"]],
      stem: `A file occupies ${b} blocks (${bf} records per block); a single-level index on the search key occupies ${ib} blocks. The program prints the block accesses for a full scan (worst case and average, key present once), a binary search on the sorted file, and an index lookup (binary search on the index blocks, then the data block). What is printed?`,
      explain: (answer) => `Scan: ${b} worst, ⌈${b}/2⌉ on average. Binary search: ⌈log2 ${b}⌉. Index: ⌈log2 ${ib}⌉ index blocks + 1 data block. Output: ${answer}`,
      lineTags: [["b / 2", "full-scan-vs-index"], ["clog2(ib) + 1", "block-access-count"]],
      mutations: [
        { tag: "index-block-access-wrong", whyWrong: "This output stops after the index blocks. The index only gives the block address; reading the record costs one more block access.", outs: [["scanWorst", "b"], ["scanAvg", "cdiv(b, 2)"], ["binary", "clog2(b)"], ["index", "clog2(ib)"]] },
        { tag: "search-cost-confused", whyWrong: "This output costs binary search like a scan (b / 2). Binary search halves the range each step: ⌈log2 b⌉ accesses.", outs: [["scanWorst", "b"], ["scanAvg", "cdiv(b, 2)"], ["binary", "cdiv(b, 2)"], ["index", "clog2(ib) + 1"]] },
        { tag: "index-scan-cost", whyWrong: `This output counts records instead of blocks. A scan reads whole blocks: ${b} of them, not ${b * bf} records.`, outs: [["scanWorst", "b * bf"], ["scanAvg", "cdiv(b * bf, 2)"], ["binary", "clog2(b)"], ["index", "clog2(ib) + 1"]] },
      ],
    };
  },
});
