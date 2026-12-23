/**
 * Compute questions on the cost of naive pattern search for a text of length n and pattern of length m: it tries
 * n − m + 1 shifts; in the worst case (text "aaa…a", pattern "aa…ab") every shift compares all m characters,
 * (n − m + 1)·m comparisons; in the best case (the first character always mismatches) one comparison per shift.
 * Wrong options are executed formula mutations: n − m shifts, n·m comparisons, and the best case taken as m.
 */
import { formulaTemplate } from "@/lib/templates/kit";

export const template = formulaTemplate({
  id: "tpl-naive-worst-best",
  nodeIds: ["algo.pattern.naive"],
  type: "compute",
  subconcepts: ["naive-shifts", "naive-worst-case", "naive-comparisons"],
  salt: 9187,
  build(r, difficulty) {
    const n = r.int(10, { easy: 30, medium: 100, hard: 1000, exam_plus: 100000 }[difficulty]), m = r.int(2, Math.min(9, n - 1));
    return {
      params: { n, m },
      vars: [["n", n], ["m", m]],
      outs: [["shifts", "n - m + 1"], ["worst", "(n - m + 1) * m"], ["best", "n - m + 1"]],
      stem: `Naive search with a text of length ${n} and a pattern of length ${m}. The program prints the number of shifts tried, the comparisons in the worst case (text of a's, pattern a…ab), and in the best case (the first character mismatches at every shift). What is printed?`,
      explain: (answer) => `Shifts 0..${n - m}: ${n - m + 1} of them; worst case compares all ${m} characters at each, best case 1. Output: ${answer}`,
      lineTags: [["n - m + 1", "naive-shifts"], ["(n - m + 1) * m", "naive-worst-case"]],
      mutations: [
        { tag: "naive-shift-count", whyWrong: `This output counts n − m shifts. Shifts run from 0 to n − m inclusive: n − m + 1.`, outs: [["shifts", "n - m"], ["worst", "(n - m) * m"], ["best", "n - m"]] },
        { tag: "naive-compare-all", whyWrong: "This output multiplies n by m. Only n − m + 1 shifts exist, since the pattern must fit inside the text.", outs: [["shifts", "n - m + 1"], ["worst", "n * m"], ["best", "n - m + 1"]] },
        { tag: "search-cost-confused", whyWrong: "This output takes m comparisons as the best case. In the best case each shift stops after its FIRST comparison.", outs: [["shifts", "n - m + 1"], ["worst", "(n - m + 1) * m"], ["best", "m"]] },
      ],
    };
  },
});
