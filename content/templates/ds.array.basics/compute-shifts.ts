/**
 * Compute questions on the cost of insertion and deletion in an array of n elements: inserting at index k moves
 * n − k elements, then deleting at index d moves (n + 1) − 1 − d elements. The program prints both move counts
 * and the final size. Wrong options are executed formula mutations: O(1) insert/delete, counts off by one, and
 * a size that forgets the delete.
 */
import { formulaTemplate } from "@/lib/templates/kit";

export const template = formulaTemplate({
  id: "tpl-array-shift-cost",
  nodeIds: ["ds.array.basics"],
  type: "compute",
  subconcepts: ["array-insert-shift-right", "array-delete-shift-left", "array-capacity-vs-size"],
  salt: 2297,
  build(r, difficulty) {
    const n = r.int(...({ easy: [5, 9], medium: [10, 40], hard: [41, 500], exam_plus: [501, 10000] } as Record<string, [number, number]>)[difficulty]);
    const k = r.int(0, n - 3);
    const d = r.int(0, n - 2);
    return {
      params: { n, k, d },
      vars: [["n", n], ["k", k], ["d", d]],
      outs: [["insertMoves", "n - k"], ["deleteMoves", "n - d"], ["size", "n"]],
      stem: `An array holds ${n} elements (with spare capacity). A value is inserted at index ${k}, then the element at index ${d} of the new array is deleted. The program prints how many elements each operation moves, and the final size. What is printed?`,
      explain: (answer) => `Inserting at k moves the n − k elements from k to the end. After it the array has n + 1 elements, so deleting at d moves the (n + 1) − 1 − d = n − d elements after d. The size returns to n. Output: ${answer}`,
      lineTags: [["n - k", "array-insert-shift-right"], ["n - d", "array-delete-shift-left"]],
      mutations: [
        { tag: "array-insert-cost-wrong", whyWrong: "This output treats insertion and deletion in the middle as O(1). Every element after the position has to move.", outs: [["insertMoves", "1"], ["deleteMoves", "1"], ["size", "n"]] },
        { tag: "array-traversal-miscount", whyWrong: "This output counts one element too many for each operation. Inserting at k moves indices k … n − 1, which is n − k elements.", outs: [["insertMoves", "n - k + 1"], ["deleteMoves", "n - d + 1"], ["size", "n"]] },
        { tag: "array-capacity-confused", whyWrong: "This output forgets that the size was counted before the delete. Insert adds one element and delete removes one, so the size is back to n.", outs: [["insertMoves", "n - k"], ["deleteMoves", "n - 1 - d"], ["size", "n + 1"]] },
      ],
    };
  },
});
