/**
 * Compute questions on 0-based heap index arithmetic: for index i the program prints the parent, left child,
 * right child and level (root at level 0). Wrong options are executed formula mutations: 1-based formulas on a
 * 0-based array, formulas shifted by one, and a level computed with the wrong boundary.
 */
import { formulaTemplate } from "@/lib/templates/kit";

export const template = formulaTemplate({
  id: "tpl-heap-indices",
  nodeIds: ["ds.heap.array-index"],
  type: "compute",
  subconcepts: ["heap-parent-index", "heap-child-index", "heap-one-based-vs-zero-based"],
  salt: 6011,
  build(r, difficulty) {
    const i = r.int(...({ easy: [1, 6], medium: [7, 30], hard: [31, 200], exam_plus: [201, 3000] } as Record<string, [number, number]>)[difficulty]);
    return {
      params: { i },
      vars: [["i", i]],
      outs: [["parent", "(i - 1) / 2"], ["left", "2 * i + 1"], ["right", "2 * i + 2"], ["level", "clog2(i + 2) - 1"]],
      stem: `A binary heap is stored in a 0-based array (root at index 0). For the node at index ${i}, the program prints the parent index, the left and right child indices, and the node's level (root = level 0). What is printed?`,
      explain: (answer) => `0-based: parent (i − 1)/2, children 2i + 1 and 2i + 2. Level L holds indices 2^L − 1 … 2^(L+1) − 2, so the level is ⌊log2(i + 1)⌋. Output: ${answer}`,
      lineTags: [["(i - 1) / 2", "heap-parent-index"], ["2 * i + 1", "heap-child-index"]],
      mutations: [
        { tag: "heap-index-base-mixed", whyWrong: "This output uses the 1-based formulas i/2, 2i and 2i + 1 on a 0-based array.", outs: [["parent", "i / 2"], ["left", "2 * i"], ["right", "2 * i + 1"], ["level", "clog2(i + 2) - 1"]] },
        { tag: "heap-index-arithmetic", whyWrong: "This output shifts every index by one. With the root at 0, the children of i are 2i + 1 and 2i + 2 and the parent is (i − 1)/2.", outs: [["parent", "(i + 1) / 2"], ["left", "2 * i + 2"], ["right", "2 * i + 3"], ["level", "clog2(i + 2) - 1"]] },
        { tag: "tree-level-off-by-one", whyWrong: "This output misplaces the level boundaries. Level L starts at index 2^L − 1, so the level is ⌊log2(i + 1)⌋.", outs: [["parent", "(i - 1) / 2"], ["left", "2 * i + 1"], ["right", "2 * i + 2"], ["level", "clog2(i + 1)"]] },
      ],
    };
  },
});
