/**
 * Compute questions on tree types: a complete binary tree with n nodes has height ⌊log2 n⌋ (edges); a perfect
 * tree of height h has 2^(h+1) − 1 nodes and 2^h leaves; a full tree with L leaves has 2L − 1 nodes; a
 * degenerate (chain) tree with n nodes has height n − 1. The program computes ⌊log2 n⌋ as clog2(n + 1) − 1.
 * Wrong options are executed formula mutations: perfect-tree counts with h levels, full-tree nodes = 2L, and a
 * degenerate tree given the complete tree's height.
 */
import { formulaTemplate } from "@/lib/templates/kit";

export const template = formulaTemplate({
  id: "tpl-bt-type-counts",
  nodeIds: ["ds.bt.types"],
  type: "compute",
  subconcepts: ["complete-binary-tree", "perfect-binary-tree", "full-binary-tree", "degenerate-tree"],
  salt: 7333,
  build(r, difficulty) {
    const n = r.int(5, { easy: 20, medium: 40, hard: 100, exam_plus: 300 }[difficulty]), h = r.int(2, 6), L = r.int(3, 30);
    return {
      params: { n, h, L },
      vars: [["n", n], ["h", h], ["L", L]],
      outs: [["completeH", "clog2(n + 1) - 1"], ["perfectNodes", "pw(2, h + 1) - 1"], ["perfectLeaves", "pw(2, h)"], ["fullNodes", "2 * L - 1"], ["chainH", "n - 1"]],
      stem: `The program prints: the height (edges) of a complete binary tree with ${n} nodes, the nodes and leaves of a perfect binary tree of height ${h}, the nodes of a full binary tree with ${L} leaves, and the height of a degenerate (chain) tree with ${n} nodes. What is printed?`,
      explain: (answer) => `Complete: ⌊log2 ${n}⌋. Perfect height ${h}: 2^${h + 1} − 1 nodes, 2^${h} leaves. Full with ${L} leaves: ${L} − 1 internal nodes, ${2 * L - 1} in all. Chain: ${n} − 1. Output: ${answer}`,
      lineTags: [["clog2(n + 1) - 1", "complete-binary-tree"], ["pw(2, h + 1) - 1", "perfect-binary-tree"], ["2 * L - 1", "full-binary-tree"], ["n - 1", "degenerate-tree"]],
      mutations: [
        { tag: "perfect-count-off", whyWrong: `This output counts a perfect tree of height ${h} as ${h} levels. Height ${h} in edges has ${h + 1} levels: 2^${h + 1} − 1 nodes and 2^${h} leaves.`, outs: [["completeH", "clog2(n + 1) - 1"], ["perfectNodes", "pw(2, h) - 1"], ["perfectLeaves", "pw(2, h - 1)"], ["fullNodes", "2 * L - 1"], ["chainH", "n - 1"]] },
        { tag: "full-tree-count-wrong", whyWrong: `This output gives a full tree 2L nodes. A full tree with ${L} leaves has ${L} − 1 internal nodes, so 2L − 1 in all.`, outs: [["completeH", "clog2(n + 1) - 1"], ["perfectNodes", "pw(2, h + 1) - 1"], ["perfectLeaves", "pw(2, h)"], ["fullNodes", "2 * L"], ["chainH", "n - 1"]] },
        { tag: "tree-type-confused", whyWrong: `This output gives the chain the complete tree's height. A degenerate tree has one node per level: height ${n} − 1.`, outs: [["completeH", "clog2(n + 1) - 1"], ["perfectNodes", "pw(2, h + 1) - 1"], ["perfectLeaves", "pw(2, h)"], ["fullNodes", "2 * L - 1"], ["chainH", "clog2(n + 1) - 1"]] },
      ],
    };
  },
});
