/**
 * Compute questions on selection sort over n values: comparisons on any input (always n(n − 1)/2, even when
 * sorted), the most swaps it can make (n − 1), and how many positions are final after k passes (the first k).
 * Wrong options are executed formula mutations: fewer comparisons on sorted input, a swap per comparison, and
 * the END of the array taken as final.
 */
import { formulaTemplate } from "@/lib/templates/kit";

export const template = formulaTemplate({
  id: "tpl-selection-counts",
  nodeIds: ["algo.sort.selection"],
  type: "compute",
  subconcepts: ["selection-swap-count", "selection-pass-state"],
  salt: 2861,
  build(r, difficulty) {
    const n = r.int(...({ easy: [5, 8], medium: [9, 20], hard: [21, 100], exam_plus: [101, 2000] } as Record<string, [number, number]>)[difficulty]);
    const k = r.int(1, n - 2);
    return {
      params: { n, k },
      vars: [["n", n], ["k", k]],
      outs: [["cmp", "n * (n - 1) / 2"], ["sortedCmp", "n * (n - 1) / 2"], ["maxSwaps", "n - 1"], ["finalFrom", "0"], ["finalTo", "k - 1"]],
      stem: `Selection sort (find the minimum of the unsorted part, swap it into place) runs on ${n} values. The program prints the comparisons for a random input and for an already-sorted input, the most swaps it can make, and the index range that is guaranteed final after ${k} passes. What is printed?`,
      explain: (answer) => `Every pass scans the whole unsorted part, so comparisons are n(n − 1)/2 whatever the input. Each pass makes at most one swap: n − 1 in total. After k passes, positions 0 … k − 1 hold the k smallest values. Output: ${answer}`,
      lineTags: [["n * (n - 1) / 2", "selection-swap-count"]],
      mutations: [
        { tag: "selection-adaptive-assumed", whyWrong: "This output gives sorted input fewer comparisons. Selection sort still scans for the minimum in every pass.", outs: [["cmp", "n * (n - 1) / 2"], ["sortedCmp", "n - 1"], ["maxSwaps", "n - 1"], ["finalFrom", "0"], ["finalTo", "k - 1"]] },
        { tag: "selection-swap-misread", whyWrong: "This output swaps on every comparison. Selection sort swaps once per pass, after the minimum is found.", outs: [["cmp", "n * (n - 1) / 2"], ["sortedCmp", "n * (n - 1) / 2"], ["maxSwaps", "n * (n - 1) / 2"], ["finalFrom", "0"], ["finalTo", "k - 1"]] },
        { tag: "selection-pass-misread", whyWrong: "This output treats the END of the array as final, as in bubble sort. Selection sort fixes the FRONT: positions 0 … k − 1.", outs: [["cmp", "n * (n - 1) / 2"], ["sortedCmp", "n * (n - 1) / 2"], ["maxSwaps", "n - 1"], ["finalFrom", "n - k"], ["finalTo", "n - 1"]] },
      ],
    };
  },
});
