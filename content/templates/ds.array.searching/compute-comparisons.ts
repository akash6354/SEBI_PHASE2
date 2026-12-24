/**
 * Compute questions on linear-search comparison counts over n distinct values (n odd): the key at 1-based
 * position p, an absent key, and the average over all successful searches. Wrong options are executed formula
 * mutations: a 0-based count, one comparison short for an absent key, and n/2 as the average.
 */
import { formulaTemplate } from "@/lib/templates/kit";

export const template = formulaTemplate({
  id: "tpl-search-comparisons",
  nodeIds: ["ds.array.searching"],
  type: "compute",
  subconcepts: ["linear-search-array", "search-first-last-occurrence"],
  salt: 4129,
  build(r, difficulty) {
    const n = 2 * r.int(...({ easy: [3, 6], medium: [7, 30], hard: [31, 300], exam_plus: [301, 5000] } as Record<string, [number, number]>)[difficulty]) + 1;
    const p = r.int(2, n - 1);
    return {
      params: { n, p },
      vars: [["n", n], ["p", p]],
      outs: [["found", "p"], ["absent", "n"], ["average", "(n + 1) / 2"]],
      stem: `A linear search scans ${n} distinct values from the left and stops at the first match. The program prints the comparisons when the key is the ${p}th element, when the key is absent, and on average over all successful searches. What is printed?`,
      explain: (answer) => `Finding the p-th element costs p comparisons; an absent key is compared with all n. Averaging 1 + 2 + … + n over n positions gives (n + 1)/2. Output: ${answer}`,
      lineTags: [["(n + 1) / 2", "linear-search-array"]],
      mutations: [
        { tag: "find-index-miscount", whyWrong: "This output counts from 0. The p-th element (1-based) is reached on the p-th comparison.", outs: [["found", "p - 1"], ["absent", "n"], ["average", "(n + 1) / 2"]] },
        { tag: "linear-count-wrong", whyWrong: "This output stops one element early for an absent key. Every one of the n elements must be compared before reporting 'not found'.", outs: [["found", "p"], ["absent", "n - 1"], ["average", "(n + 1) / 2"]] },
        { tag: "count-miscount", whyWrong: "This output averages to n/2. The average of 1, 2, …, n is (n + 1)/2.", outs: [["found", "p"], ["absent", "n"], ["average", "n / 2"]] },
      ],
    };
  },
});
