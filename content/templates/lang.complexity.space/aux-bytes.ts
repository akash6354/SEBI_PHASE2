/**
 * Complexity questions on auxiliary space in bytes for an n-element int array (4 bytes per int): merge sort's
 * buffer holds n ints; quicksort's stack is ⌈log2 n⌉ frames deep in the best case and n frames in the worst
 * (each frame f bytes); an in-place reversal uses one temporary int. Wrong options are executed formula
 * mutations: the input array counted as auxiliary space, the recursion stack left out of quicksort, and the
 * worst case taken as log n frames too.
 */
import { formulaTemplate } from "@/lib/templates/kit";

export const template = formulaTemplate({
  id: "tpl-aux-bytes",
  nodeIds: ["lang.complexity.space"],
  type: "complexity",
  subconcepts: ["auxiliary-space", "recursion-stack-space", "in-place"],
  salt: 2621,
  build(r, difficulty) {
    const n = r.pick({ easy: [16, 32, 64], medium: [100, 128, 500], hard: [1000, 1024, 4096], exam_plus: [10000, 65536, 100000] }[difficulty]);
    const f = r.pick([32, 48, 64]);
    return {
      params: { n, f },
      vars: [["n", n], ["f", f]],
      outs: [["mergeBuf", "4 * n"], ["quickBest", "clog2(n) * f"], ["quickWorst", "n * f"], ["reverse", "4"]],
      stem: `Sorting an array of ${n} ints (4 bytes each): the program prints merge sort's auxiliary buffer in bytes, quicksort's stack space in the best case (⌈log2 n⌉ frames) and the worst case (n frames) at ${f} bytes per frame, and the extra space of reversing the array in place with one temporary int. What is printed?`,
      explain: (answer) => `Auxiliary space excludes the input: merge sort needs a second array (4·${n} bytes); quicksort's cost is its recursion stack; an in-place reversal needs one int. Output: ${answer}`,
      lineTags: [["4 * n", "auxiliary-space"], ["clog2(n) * f", "recursion-stack-space"], ["4", "in-place"]],
      mutations: [
        { tag: "in-place-misjudged", whyWrong: "This output counts the input array itself as extra space. Auxiliary space is what the algorithm needs beyond its input.", outs: [["mergeBuf", "8 * n"], ["quickBest", "4 * n + clog2(n) * f"], ["quickWorst", "4 * n + n * f"], ["reverse", "4 * n + 4"]] },
        { tag: "stack-space-ignored", whyWrong: "This output gives quicksort no extra space because it sorts in place. Its recursion stack is extra space: log n frames at best, n at worst.", outs: [["mergeBuf", "4 * n"], ["quickBest", "0"], ["quickWorst", "0"], ["reverse", "4"]] },
        { tag: "worst-case-depth-misjudged", whyWrong: "This output keeps the stack logarithmic in the worst case. With bad pivots every call peels off one element, so the depth reaches n.", outs: [["mergeBuf", "4 * n"], ["quickBest", "clog2(n) * f"], ["quickWorst", "clog2(n) * f"], ["reverse", "4"]] },
      ],
    };
  },
});
