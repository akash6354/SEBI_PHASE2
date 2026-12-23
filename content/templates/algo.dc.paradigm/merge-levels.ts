/**
 * Compute questions on the recursion tree of merge sort for n = 2^k: there are k + 1 levels (log2 n + 1), level
 * j has 2^j subproblems of size n / 2^j, every level does n units of merge work except the leaves, so the total
 * merge work is n·log2 n; the number of merge calls is n − 1. Wrong options are executed formula mutations: levels
 * counted as log2 n, work per level taken as the subproblem size only, and merge calls counted as n.
 */
import { formulaTemplate } from "@/lib/templates/kit";

export const template = formulaTemplate({
  id: "tpl-merge-levels",
  nodeIds: ["algo.dc.paradigm"],
  type: "compute",
  subconcepts: ["dc-recurrence", "divide-conquer-combine"],
  salt: 8233,
  build(r, difficulty) {
    const k = r.int(...({ easy: [3, 4], medium: [4, 6], hard: [6, 8], exam_plus: [8, 12] } as Record<string, [number, number]>)[difficulty]);
    const n = 2 ** k;
    const j = r.int(1, k - 1);
    return {
      params: { n, j },
      vars: [["n", n], ["j", j]],
      outs: [["levels", "clog2(n) + 1"], ["levelJ", "pw(2, j)"], ["sizeJ", "n / pw(2, j)"], ["work", "n * clog2(n)"], ["merges", "n - 1"]],
      stem: `Merge sort on n = ${n} elements. The program prints the number of levels of the recursion tree, the number of subproblems and their size on level ${j} (root = level 0), the total merge work (n per merging level), and the number of merge calls. What is printed?`,
      explain: (answer) => `log2 ${n} = ${k}, so ${k + 1} levels; level ${j} has 2^${j} subproblems of size ${n}/2^${j}; ${k} merging levels × ${n} = ${n * k}; a binary recursion tree with ${n} leaves has ${n - 1} internal (merge) nodes. Output: ${answer}`,
      lineTags: [["clog2(n) + 1", "dc-recurrence"], ["n * clog2(n)", "divide-conquer-combine"]],
      mutations: [
        { tag: "recurrence-misread", whyWrong: `This output counts log2 ${n} levels. With the root level and the leaf level both counted there are log2 n + 1.`, outs: [["levels", "clog2(n)"], ["levelJ", "pw(2, j)"], ["sizeJ", "n / pw(2, j)"], ["work", "n * clog2(n)"], ["merges", "n - 1"]] },
        { tag: "dc-combine-cost-ignored", whyWrong: "This output charges each level only one subproblem's size. A level's subproblems together cover all n elements, so merging a level costs n.", outs: [["levels", "clog2(n) + 1"], ["levelJ", "pw(2, j)"], ["sizeJ", "n / pw(2, j)"], ["work", "n * 2 - 2"], ["merges", "n - 1"]] },
        { tag: "dc-base-case-cost", whyWrong: "This output counts n merge calls. The leaves (single elements) are not merges; a binary tree with n leaves has n − 1 internal nodes.", outs: [["levels", "clog2(n) + 1"], ["levelJ", "pw(2, j)"], ["sizeJ", "n / pw(2, j)"], ["work", "n * clog2(n)"], ["merges", "n"]] },
      ],
    };
  },
});
