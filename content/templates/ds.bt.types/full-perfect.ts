/**
 * Compute questions on full and perfect trees from one count. A full binary tree with n nodes (n odd) has
 * (n + 1)/2 leaves and (n − 1)/2 internal nodes. A perfect tree with L leaves (a power of two) has height log2 L
 * (= clog2(L)) and 2L − 1 nodes. Wrong options are executed formula mutations: full-tree leaves taken as n/2,
 * the perfect tree's height taken as log2 L + 1, and its node count taken as 2L.
 */
import { formulaTemplate } from "@/lib/templates/kit";

export const template = formulaTemplate({
  id: "tpl-full-perfect",
  nodeIds: ["ds.bt.types"],
  type: "compute",
  subconcepts: ["full-binary-tree", "perfect-binary-tree"],
  salt: 7451,
  build(r, difficulty) {
    const n = 2 * r.int(3, { easy: 10, medium: 30, hard: 80, exam_plus: 250 }[difficulty]) + 1;
    const L = 2 ** r.int(2, 7);
    return {
      params: { n, L },
      vars: [["n", n], ["L", L]],
      outs: [["fullLeaves", "(n + 1) / 2"], ["fullInternal", "(n - 1) / 2"], ["perfectHeight", "clog2(L)"], ["perfectNodes", "2 * L - 1"]],
      stem: `A full binary tree has ${n} nodes, and a perfect binary tree has ${L} leaves. The program prints the full tree's leaves and internal nodes, and the perfect tree's height (edges) and number of nodes. What is printed?`,
      explain: (answer) => `In a full tree every internal node has 2 children, so leaves = internal + 1: ${(n + 1) / 2} and ${(n - 1) / 2}. A perfect tree with ${L} leaves has log2 ${L} levels below the root and ${2 * L - 1} nodes. Output: ${answer}`,
      lineTags: [["(n + 1) / 2", "full-binary-tree"], ["2 * L - 1", "perfect-binary-tree"]],
      mutations: [
        { tag: "leaves-internal-confused", whyWrong: `This output splits the ${n} nodes in half. A full tree has one more leaf than internal nodes: (n + 1)/2 leaves.`, outs: [["fullLeaves", "n / 2"], ["fullInternal", "n / 2"], ["perfectHeight", "clog2(L)"], ["perfectNodes", "2 * L - 1"]] },
        { tag: "height-convention-mixed", whyWrong: `This output counts levels instead of edges. A perfect tree with ${L} leaves has log2 ${L} edges from root to leaf.`, outs: [["fullLeaves", "(n + 1) / 2"], ["fullInternal", "(n - 1) / 2"], ["perfectHeight", "clog2(L) + 1"], ["perfectNodes", "2 * L - 1"]] },
        { tag: "full-tree-count-wrong", whyWrong: `This output gives the perfect tree 2L nodes. It has L leaves and L − 1 internal nodes: 2L − 1.`, outs: [["fullLeaves", "(n + 1) / 2"], ["fullInternal", "(n - 1) / 2"], ["perfectHeight", "clog2(L)"], ["perfectNodes", "2 * L"]] },
      ],
    };
  },
});
