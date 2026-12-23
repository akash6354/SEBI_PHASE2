/**
 * Compute questions on the size of a complete state-space tree with branching factor b and depth n: level i has
 * b^i nodes, so there are b^n leaves and (b^(n+1) − 1)/(b − 1) nodes in all; the binary include/exclude tree of
 * subsets (b = 2) has 2^(n+1) − 1 nodes. Wrong options are executed formula mutations: the leaves reported as the
 * node count, the depth counted as n − 1 levels below the root, and every tree assumed binary.
 */
import { formulaTemplate } from "@/lib/templates/kit";

export const template = formulaTemplate({
  id: "tpl-state-tree-size",
  nodeIds: ["algo.bt.counting-pruning"],
  type: "compute",
  subconcepts: ["state-space-tree", "count-backtrack-calls"],
  salt: 6007,
  build(r, difficulty) {
    const b = r.int(3, 5), n = r.int(2, { easy: 3, medium: 4, hard: 5, exam_plus: 6 }[difficulty]), s = r.int(3, 8);
    return {
      params: { b, n, s },
      vars: [["b", b], ["n", n], ["s", s]],
      outs: [["leaves", "pw(b, n)"], ["nodes", "(pw(b, n + 1) - 1) / (b - 1)"], ["subsetNodes", "pw(2, s + 1) - 1"]],
      stem: `A backtracking search makes ${b} choices at each of ${n} levels (a complete tree of depth ${n}). The program prints its number of leaves and of nodes (calls), and the number of nodes in the include/exclude subset tree for ${s} items. What is printed?`,
      explain: (answer) => `Level i has ${b}^i nodes: ${b}^${n} leaves, and summing the levels 0..${n} gives (${b}^${n + 1} − 1)/(${b} − 1). The subset tree has 2^${s + 1} − 1 nodes. Output: ${answer}`,
      lineTags: [["pw(b, n)", "state-space-tree"], ["(pw(b, n + 1) - 1) / (b - 1)", "count-backtrack-calls"]],
      mutations: [
        { tag: "state-tree-miscount", whyWrong: "This output counts only the leaves as calls. Every internal node of the tree is a call too.", outs: [["leaves", "pw(b, n)"], ["nodes", "pw(b, n)"], ["subsetNodes", "pw(2, s)"]] },
        { tag: "recursion-depth-vs-calls", whyWrong: `This output stops one level early (depth n − 1). The tree has levels 0..${n}, so its leaves are ${b}^${n}.`, outs: [["leaves", "pw(b, n - 1)"], ["nodes", "(pw(b, n) - 1) / (b - 1)"], ["subsetNodes", "pw(2, s) - 1"]] },
        { tag: "state-tree-binary-assumed", whyWrong: `This output treats the tree as binary. Each node here has ${b} children.`, outs: [["leaves", "pw(2, n)"], ["nodes", "pw(2, n + 1) - 1"], ["subsetNodes", "pw(2, s + 1) - 1"]] },
      ],
    };
  },
});
