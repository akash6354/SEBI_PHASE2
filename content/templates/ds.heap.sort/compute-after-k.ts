/**
 * Compute questions on heap sort's state with a max-heap over a 0-based array of n elements (ascending result):
 * after k extraction passes, positions n − k … n − 1 hold the k largest values in final order, the heap has
 * n − k elements, and the sort needs n − 1 passes in total. Wrong options are executed formula mutations: the
 * maxima placed at the front, a heap that does not shrink, and one pass too many.
 */
import { formulaTemplate } from "@/lib/templates/kit";

export const template = formulaTemplate({
  id: "tpl-heapsort-after-k",
  nodeIds: ["ds.heap.sort"],
  type: "compute",
  subconcepts: ["heapsort-steps", "heapsort-array-after-pass"],
  salt: 2741,
  build(r, difficulty) {
    const n = r.int(...({ easy: [5, 9], medium: [10, 30], hard: [31, 200], exam_plus: [201, 5000] } as Record<string, [number, number]>)[difficulty]);
    const k = r.int(2, n - 2);
    return {
      params: { n, k },
      vars: [["n", n], ["k", k]],
      outs: [["finalFrom", "n - k"], ["finalTo", "n - 1"], ["heapSize", "n - k"], ["passes", "n - 1"]],
      stem: `Heap sort with a max-heap sorts a 0-based array of ${n} elements into ascending order. After ${k} extraction passes (swap the root with the last heap element, shrink, sift down), the program prints the index range that is final, the heap size, and the total number of passes the sort needs. What is printed?`,
      explain: (answer) => `Each pass moves the current maximum to the end of the heap region and shrinks the heap by one, so after k passes the last k positions are final. The last element left needs no pass: n − 1 in total. Output: ${answer}`,
      lineTags: [["n - k", "heapsort-array-after-pass"]],
      mutations: [
        { tag: "heapsort-direction-wrong", whyWrong: "This output fills the FRONT with the maxima. A max-heap sort swaps each maximum to the end, building the ascending result from the back.", outs: [["finalFrom", "0"], ["finalTo", "k - 1"], ["heapSize", "n - k"], ["passes", "n - 1"]] },
        { tag: "heapsort-shrink-wrong", whyWrong: "This output keeps the heap at full size. After each swap the heap shrinks by one so the sorted tail is left alone.", outs: [["finalFrom", "n - k"], ["finalTo", "n - 1"], ["heapSize", "n"], ["passes", "n - 1"]] },
        { tag: "heapsort-pass-miscounted", whyWrong: "This output needs n passes. When one element remains it is already the smallest, so n − 1 passes suffice.", outs: [["finalFrom", "n - k"], ["finalTo", "n - 1"], ["heapSize", "n - k"], ["passes", "n"]] },
      ],
    };
  },
});
