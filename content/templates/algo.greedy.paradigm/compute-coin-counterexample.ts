/**
 * Compute questions on a greedy counterexample: with coins {1, c, c + 1} and amount 2c, largest-first takes one
 * c + 1 and then c − 1 ones (c coins), while the optimum is two coins of c. The program prints the greedy count,
 * the optimal count and the coins wasted. Wrong options are executed formula mutations: greedy assumed optimal,
 * the optimum taken from greedy, and the big coin left out of the greedy count.
 */
import { formulaTemplate } from "@/lib/templates/kit";

export const template = formulaTemplate({
  id: "tpl-coin-counterexample",
  nodeIds: ["algo.greedy.paradigm"],
  type: "compute",
  subconcepts: ["greedy-counterexample", "greedy-choice-property"],
  salt: 8293,
  build(r, difficulty) {
    const c = r.int(...({ easy: [3, 5], medium: [6, 12], hard: [13, 40], exam_plus: [41, 200] } as Record<string, [number, number]>)[difficulty]);
    return {
      params: { c },
      vars: [["c", c]],
      outs: [["greedy", "1 + (2 * c - (c + 1))"], ["optimal", "2"], ["wasted", "1 + (2 * c - (c + 1)) - 2"]],
      stem: `Coins are 1, ${c} and ${c + 1}; the amount is ${2 * c}. The program prints how many coins largest-coin-first uses, the minimum possible number of coins, and the difference. What is printed?`,
      explain: (answer) => `Greedy takes ${c + 1} first and must finish with ${c - 1} ones: ${c} coins. Two coins of ${c} make ${2 * c}, so the greedy-choice property fails for this coin system. Output: ${answer}`,
      lineTags: [["2 * c - (c + 1)", "greedy-counterexample"]],
      mutations: [
        { tag: "greedy-coin-misread", whyWrong: `This output assumes largest-first is optimal here. After taking ${c + 1}, only ones remain usable, so greedy needs ${c} coins.`, outs: [["greedy", "2"], ["optimal", "2"], ["wasted", "0"]] },
        { tag: "greedy-dp-confused", whyWrong: `This output takes the greedy count as the optimum. Checking every choice (as DP does) finds ${c} + ${c} with two coins.`, outs: [["greedy", "1 + (2 * c - (c + 1))"], ["optimal", "1 + (2 * c - (c + 1))"], ["wasted", "0"]] },
        { tag: "off-by-one-bound", whyWrong: `This output counts only the ones. Greedy also used the coin ${c + 1}.`, outs: [["greedy", "2 * c - (c + 1)"], ["optimal", "2"], ["wasted", "2 * c - (c + 1) - 2"]] },
      ],
    };
  },
});
