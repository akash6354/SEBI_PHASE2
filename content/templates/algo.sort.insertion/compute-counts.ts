/**
 * Compute questions on insertion sort over n distinct values: comparisons and shifts on sorted input (n − 1
 * and 0) and shifts on reverse-sorted input (one per inversion, n(n − 1)/2). Wrong options are executed formula
 * mutations: quadratic comparisons on sorted input, one shift per element, and a shift count unrelated to
 * inversions.
 */
import { formulaTemplate } from "@/lib/templates/kit";

export const template = formulaTemplate({
  id: "tpl-insertion-counts",
  nodeIds: ["algo.sort.insertion"],
  type: "compute",
  subconcepts: ["insertion-best-case", "insertion-shift-count"],
  salt: 3907,
  build(r, difficulty) {
    const n = r.int(...({ easy: [4, 7], medium: [8, 20], hard: [21, 100], exam_plus: [101, 2000] } as Record<string, [number, number]>)[difficulty]);
    return {
      params: { n },
      vars: [["n", n]],
      outs: [["sortedCmp", "n - 1"], ["sortedShifts", "0"], ["reverseShifts", "n * (n - 1) / 2"]],
      stem: `Insertion sort runs on ${n} distinct values. The program prints the comparisons and the shifts for already-sorted input, then the shifts for reverse-sorted input. What is printed?`,
      explain: (answer) => `On sorted input each new element is compared once with its left neighbour and stays put: n − 1 comparisons, 0 shifts. Shifts equal inversions, and reverse order has every pair inverted: n(n − 1)/2. Output: ${answer}`,
      lineTags: [["n * (n - 1) / 2", "insertion-shift-count"]],
      mutations: [
        { tag: "insertion-best-misread", whyWrong: "This output makes sorted input quadratic. Each element stops after one comparison, so the best case is n − 1.", outs: [["sortedCmp", "n * (n - 1) / 2"], ["sortedShifts", "0"], ["reverseShifts", "n * (n - 1) / 2"]] },
        { tag: "insertion-shift-wrong", whyWrong: "This output moves every element once on sorted input. Nothing is out of order, so nothing shifts.", outs: [["sortedCmp", "n - 1"], ["sortedShifts", "n - 1"], ["reverseShifts", "n * (n - 1) / 2"]] },
        { tag: "insertion-shift-misread", whyWrong: "This output shifts each element only once on reverse input. The i-th element moves past all i elements before it: shifts = inversions.", outs: [["sortedCmp", "n - 1"], ["sortedShifts", "0"], ["reverseShifts", "n - 1"]] },
      ],
    };
  },
});
