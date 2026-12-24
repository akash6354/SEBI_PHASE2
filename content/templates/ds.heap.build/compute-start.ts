/**
 * Compute questions on bottom-up build-heap over a 0-based array of n elements (n odd): the program prints the
 * index where sift-down starts, the number of internal nodes and the number of leaves. Wrong options are
 * executed formula mutations: starting at n/2 (a 1-based habit), starting at the last element, and leaves and
 * internal nodes swapped.
 */
import { formulaTemplate } from "@/lib/templates/kit";

export const template = formulaTemplate({
  id: "tpl-build-heap-start",
  nodeIds: ["ds.heap.build"],
  type: "compute",
  subconcepts: ["build-heap-start-index", "build-heap-bottom-up"],
  salt: 3803,
  build(r, difficulty) {
    const n = 2 * r.int(...({ easy: [2, 6], medium: [7, 25], hard: [26, 250], exam_plus: [251, 5000] } as Record<string, [number, number]>)[difficulty]) + 1;
    return {
      params: { n },
      vars: [["n", n]],
      outs: [["start", "n / 2 - 1"], ["internal", "n / 2"], ["leaves", "n - n / 2"]],
      stem: `Bottom-up build-heap runs sift-down from the last internal node back to the root of a 0-based array of ${n} elements. The program prints the starting index, the number of internal nodes and the number of leaves. What is printed?`,
      explain: (answer) => `Indices n/2 … n − 1 are leaves (they have no children), so sift-down starts at n/2 − 1. There are n/2 internal nodes and n − n/2 leaves. Output: ${answer}`,
      lineTags: [["n / 2 - 1", "build-heap-start-index"]],
      mutations: [
        { tag: "heap-index-base-mixed", whyWrong: "This output starts at n/2, which is the first LEAF in a 0-based array. The last internal node is n/2 − 1.", outs: [["start", "n / 2"], ["internal", "n / 2"], ["leaves", "n - n / 2"]] },
        { tag: "build-start-index-wrong", whyWrong: "This output starts at the last element. Leaves are already heaps, so the work starts at the last internal node.", outs: [["start", "n - 1"], ["internal", "n / 2"], ["leaves", "n - n / 2"]] },
        { tag: "leaves-internal-confused", whyWrong: "This output swaps leaves and internal nodes. In a heap of odd size, the leaves are the larger half.", outs: [["start", "n / 2 - 1"], ["internal", "n - n / 2"], ["leaves", "n / 2"]] },
      ],
    };
  },
});
