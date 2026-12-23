/**
 * Compute questions on a range query answered through a B+ tree vs a full scan: the tree is h levels deep down to
 * the leaves, the k matching keys sit in ⌈k / L⌉ consecutive leaves (L keys per leaf, followed through the leaf
 * links), and with a clustered file the rows occupy ⌈k / bf⌉ data blocks; a full scan reads all b blocks. The
 * program prints both costs. Wrong options are executed formula mutations: each matching key looked up from the
 * root again (no leaf links), the leaf scan left out, and the full scan counted as half the blocks.
 */
import { formulaTemplate } from "@/lib/templates/kit";

export const template = formulaTemplate({
  id: "tpl-range-scan-cost",
  nodeIds: ["ds.index.lookup-cost"],
  type: "compute",
  subconcepts: ["range-query-index", "block-access-count", "full-scan-vs-index"],
  salt: 3271,
  build(r, difficulty) {
    const h = r.int(2, 4), L = r.pick([20, 40, 50]), bf = r.pick([10, 20, 25]);
    const k = r.int(L + 1, { easy: 3, medium: 5, hard: 10, exam_plus: 20 }[difficulty] * L);
    const b = r.int(500, 5000);
    if (k % L === 0 || k % bf === 0) return null;
    return {
      params: { h, L, bf, k, b },
      vars: [["h", h], ["L", L], ["bf", bf], ["k", k], ["b", b]],
      outs: [["index", "h + cdiv(k, L) - 1 + cdiv(k, bf)"], ["scan", "b"]],
      stem: `A clustered file of ${b} blocks (${bf} rows per block) has a B+ tree index whose leaves hold ${L} keys each; reaching the first leaf reads ${h} blocks. A range query matches ${k} rows. The program prints the block reads via the index (root-to-leaf path, then the further leaves through the leaf links, then the data blocks) and for a full scan. What is printed?`,
      explain: (answer) => `${h} blocks reach the first leaf; the other ⌈${k}/${L}⌉ − 1 leaves follow by links; the rows lie in ⌈${k}/${bf}⌉ data blocks. A full scan reads all ${b}. Output: ${answer}`,
      lineTags: [["cdiv(k, L)", "range-query-index"], ["cdiv(k, bf)", "block-access-count"]],
      mutations: [
        { tag: "index-scan-cost", whyWrong: `This output searches from the root for every matching key. The B+ tree's leaves are linked, so after the first leaf the range is read leaf by leaf.`, outs: [["index", "k * h + cdiv(k, bf)"], ["scan", "b"]] },
        { tag: "index-block-access-wrong", whyWrong: "This output stops after the first leaf. The range spans several leaves, and the rows themselves still have to be read.", outs: [["index", "h"], ["scan", "b"]] },
        { tag: "index-always-faster", whyWrong: "This output counts a full scan as half the file, as if it stopped early. A range query on an unindexed column must read every block.", outs: [["index", "h + cdiv(k, L) - 1 + cdiv(k, bf)"], ["scan", "cdiv(b, 2)"]] },
      ],
    };
  },
});
