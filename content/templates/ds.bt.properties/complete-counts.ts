/**
 * Compute questions on a complete binary tree with n nodes (array layout): leaves are the indices n/2 .. n−1, so
 * there are n − ⌊n/2⌋ = ⌈n/2⌉ leaves and ⌊n/2⌋ internal nodes; the height (edges) is ⌊log2 n⌋, computed as
 * clog2(n + 1) − 1; there are n − 1 edges. Wrong options are executed formula mutations: ⌊n/2⌋ leaves, the
 * height one too large (⌈log2 n⌉ style), and n edges.
 */
import { formulaTemplate } from "@/lib/templates/kit";

export const template = formulaTemplate({
  id: "tpl-complete-counts",
  nodeIds: ["ds.bt.properties"],
  type: "compute",
  subconcepts: ["leaves-vs-internal", "nodes-vs-height", "tree-terminology"],
  salt: 6379,
  build(r, difficulty) {
    const n = r.int(5, { easy: 20, medium: 60, hard: 200, exam_plus: 1000 }[difficulty]);
    if (n % 2 === 0 && r.chance(0.5)) return null; // favour odd n, where ⌈n/2⌉ and ⌊n/2⌋ differ
    if ((n & (n + 1)) === 0) return null; // a perfect tree would make the height mutant coincide
    return {
      params: { n },
      vars: [["n", n]],
      outs: [["leaves", "n - n / 2"], ["internal", "n / 2"], ["height", "clog2(n + 1) - 1"], ["edges", "n - 1"]],
      stem: `A complete binary tree has ${n} nodes. The program prints its number of leaves, internal nodes, its height in edges, and its number of edges. What is printed?`,
      explain: (answer) => `In array form, indices ${Math.floor(n / 2)}..${n - 1} have no children: ⌈${n}/2⌉ leaves; the other ⌊${n}/2⌋ are internal. Height = ⌊log2 ${n}⌋. Every node but the root has one parent edge. Output: ${answer}`,
      lineTags: [["n - n / 2", "leaves-vs-internal"], ["clog2(n + 1) - 1", "nodes-vs-height"], ["n - 1", "tree-terminology"]],
      mutations: [
        { tag: "leaves-internal-confused", whyWrong: `This output gives ⌊${n}/2⌋ leaves. Indices ⌊n/2⌋ to n − 1 are the leaves: ⌈${n}/2⌉ of them.`, outs: [["leaves", "n / 2"], ["internal", "n - n / 2"], ["height", "clog2(n + 1) - 1"], ["edges", "n - 1"]] },
        { tag: "height-convention-mixed", whyWrong: `This output counts the height in levels (⌊log2 n⌋ + 1). In edges, a complete tree with ${n} nodes has height ⌊log2 ${n}⌋.`, outs: [["leaves", "n - n / 2"], ["internal", "n / 2"], ["height", "clog2(n + 1)"], ["edges", "n - 1"]] },
        { tag: "tree-terminology-confused", whyWrong: "This output counts n edges. A tree with n nodes has exactly n − 1 edges (each node except the root has one edge to its parent).", outs: [["leaves", "n - n / 2"], ["internal", "n / 2"], ["height", "clog2(n + 1) - 1"], ["edges", "n"]] },
      ],
    };
  },
});
