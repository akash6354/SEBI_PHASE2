/**
 * Compute questions on bubble sort with the swapped flag (outer loop at most n − 1 passes): comparisons on an
 * already sorted array (one pass, n − 1), and comparisons, swaps and passes on a reverse-sorted array. Wrong
 * options are executed formula mutations: the early exit ignored, a range that does not shrink, and one pass
 * too many.
 */
import { formulaTemplate } from "@/lib/templates/kit";

export const template = formulaTemplate({
  id: "tpl-bubble-counts",
  nodeIds: ["algo.sort.bubble"],
  type: "compute",
  subconcepts: ["bubble-early-exit", "bubble-comparisons", "bubble-swap-count"],
  salt: 1789,
  build(r, difficulty) {
    const n = r.int(...({ easy: [4, 7], medium: [8, 15], hard: [16, 60], exam_plus: [61, 1000] } as Record<string, [number, number]>)[difficulty]);
    return {
      params: { n },
      vars: [["n", n]],
      outs: [["sortedCmp", "n - 1"], ["reverseCmp", "n * (n - 1) / 2"], ["reverseSwaps", "n * (n - 1) / 2"], ["reversePasses", "n - 1"]],
      stem: `Bubble sort with a "swapped" flag (stop after a pass with no swaps; at most n − 1 passes) runs on ${n} distinct values. The program prints the comparisons for already-sorted input, then the comparisons, swaps and passes for reverse-sorted input. What is printed?`,
      explain: (answer) => `Sorted input: one pass of n − 1 comparisons finds no swap and stops. Reverse input: pass i compares n − i pairs and every comparison swaps, so both totals are n(n − 1)/2 over n − 1 passes. Output: ${answer}`,
      lineTags: [["n * (n - 1) / 2", "bubble-comparisons"]],
      mutations: [
        { tag: "bubble-early-exit-ignored", whyWrong: "This output runs every pass on sorted input. The flag stops the sort after the first pass, which makes no swaps.", outs: [["sortedCmp", "n * (n - 1) / 2"], ["reverseCmp", "n * (n - 1) / 2"], ["reverseSwaps", "n * (n - 1) / 2"], ["reversePasses", "n - 1"]] },
        { tag: "bubble-comparison-count-wrong", whyWrong: "This output compares all n − 1 pairs in every pass. After pass i the last i elements are in place, so the range shrinks.", outs: [["sortedCmp", "n - 1"], ["reverseCmp", "(n - 1) * (n - 1)"], ["reverseSwaps", "n * (n - 1) / 2"], ["reversePasses", "n - 1"]] },
        { tag: "bubble-pass-count", whyWrong: "This output needs n passes. After n − 1 passes the smallest element is already first.", outs: [["sortedCmp", "n - 1"], ["reverseCmp", "n * (n - 1) / 2"], ["reverseSwaps", "n * (n - 1) / 2"], ["reversePasses", "n"]] },
      ],
    };
  },
});
