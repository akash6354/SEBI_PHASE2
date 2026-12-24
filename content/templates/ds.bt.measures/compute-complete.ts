/**
 * Compute questions on the measures of a complete binary tree with n nodes (n odd): height in edges,
 * ⌈log2(n + 1)⌉ − 1; leaves, n − ⌊n/2⌋; and empty child links, n + 1. Wrong options are executed formula
 * mutations: height counted in nodes, leaves taken as ⌊n/2⌋, and empty links taken as n − 1.
 */
import { formulaTemplate } from "@/lib/templates/kit";

export const template = formulaTemplate({
  id: "tpl-complete-measures",
  nodeIds: ["ds.bt.measures"],
  type: "compute",
  subconcepts: ["tree-height", "leaf-count", "tree-size"],
  salt: 6653,
  build(r, difficulty) {
    const n = 2 * r.int(...({ easy: [2, 7], medium: [8, 31], hard: [32, 255], exam_plus: [256, 4000] } as Record<string, [number, number]>)[difficulty]) + 1;
    return {
      params: { n },
      vars: [["n", n]],
      outs: [["height", "clog2(n + 1) - 1"], ["leaves", "n - n / 2"], ["nullLinks", "n + 1"]],
      stem: `A complete binary tree has ${n} nodes. The program prints its height (in edges), its number of leaves and its number of empty child links. What is printed?`,
      explain: (answer) => `A complete tree with n nodes fills levels 0 … ⌈log2(n + 1)⌉ − 1. Nodes at indices ⌊n/2⌋ … n − 1 (0-based) are leaves. Every node has 2 child slots and n − 1 of them are used, leaving n + 1 empty. Output: ${answer}`,
      lineTags: [["clog2(n + 1) - 1", "tree-height"], ["n - n / 2", "leaf-count"]],
      mutations: [
        { tag: "height-convention-mixed", whyWrong: "This output counts levels (nodes on the longest path) instead of edges.", outs: [["height", "clog2(n + 1)"], ["leaves", "n - n / 2"], ["nullLinks", "n + 1"]] },
        { tag: "leaf-count-wrong", whyWrong: `This output counts the internal nodes. With ${n} nodes, ⌊n/2⌋ are internal and the rest are leaves.`, outs: [["height", "clog2(n + 1) - 1"], ["leaves", "n / 2"], ["nullLinks", "n + 1"]] },
        { tag: "size-count-wrong", whyWrong: "This output counts the USED child links (n − 1 edges). There are 2n slots, so 2n − (n − 1) = n + 1 are empty.", outs: [["height", "clog2(n + 1) - 1"], ["leaves", "n - n / 2"], ["nullLinks", "n - 1"]] },
      ],
    };
  },
});
