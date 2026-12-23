/**
 * Compute questions on binary-tree counting facts: at most 2^l nodes on level l (root = level 0); at most
 * 2^(h+1) − 1 nodes in a tree of height h (edges); n nodes have n + 1 null child pointers; a full binary tree
 * with i internal nodes has i + 1 leaves. Wrong options are executed formula mutations: levels counted from 1,
 * 2^h − 1 for the whole tree, 2n null pointers, and leaves = internal nodes.
 */
import { formulaTemplate } from "@/lib/templates/kit";

export const template = formulaTemplate({
  id: "tpl-bt-counts",
  nodeIds: ["ds.bt.properties"],
  type: "compute",
  subconcepts: ["max-nodes-level", "nodes-vs-height", "null-pointers-count", "leaves-vs-internal"],
  salt: 6271,
  build(r, difficulty) {
    const l = r.int(2, 6), h = r.int(2, { easy: 4, medium: 5, hard: 6, exam_plus: 8 }[difficulty]), n = r.int(5, 60), i = r.int(3, 40);
    return {
      params: { l, h, n, i },
      vars: [["l", l], ["h", h], ["n", n], ["i", i]],
      outs: [["levelMax", "pw(2, l)"], ["treeMax", "pw(2, h + 1) - 1"], ["nulls", "n + 1"], ["leaves", "i + 1"]],
      stem: `For binary trees (root at level 0, height counted in edges): the program prints the most nodes on level ${l}, the most nodes in a tree of height ${h}, the number of null child pointers in a tree with ${n} nodes, and the number of leaves of a full binary tree with ${i} internal nodes. What is printed?`,
      explain: (answer) => `Level ${l} holds at most 2^${l}; height ${h} at most 2^${h + 1} − 1; ${n} nodes have 2·${n} child pointers of which ${n} − 1 are used; a full tree has one more leaf than internal nodes. Output: ${answer}`,
      lineTags: [["pw(2, l)", "max-nodes-level"], ["pw(2, h + 1) - 1", "nodes-vs-height"], ["n + 1", "null-pointers-count"], ["i + 1", "leaves-vs-internal"]],
      mutations: [
        { tag: "tree-level-off-by-one", whyWrong: `This output numbers levels from 1, so level ${l} gets 2^${l + 1}. With the root at level 0, level l holds at most 2^l nodes.`, outs: [["levelMax", "pw(2, l + 1)"], ["treeMax", "pw(2, h + 1) - 1"], ["nulls", "n + 1"], ["leaves", "i + 1"]] },
        { tag: "tree-max-nodes-confused", whyWrong: `This output uses 2^h − 1 for the whole tree. Height ${h} (in edges) means ${h + 1} levels: 2^${h + 1} − 1 nodes.`, outs: [["levelMax", "pw(2, l)"], ["treeMax", "pw(2, h) - 1"], ["nulls", "n + 1"], ["leaves", "i + 1"]] },
        { tag: "null-count-wrong", whyWrong: `This output counts 2n null pointers. ${n} nodes have 2n child fields, and n − 1 of them point at real nodes (every node but the root has a parent): n + 1 are null.`, outs: [["levelMax", "pw(2, l)"], ["treeMax", "pw(2, h + 1) - 1"], ["nulls", "2 * n"], ["leaves", "i + 1"]] },
        { tag: "leaves-internal-confused", whyWrong: "This output gives a full binary tree as many leaves as internal nodes. Every internal node has exactly two children, which makes leaves = internal + 1.", outs: [["levelMax", "pw(2, l)"], ["treeMax", "pw(2, h + 1) - 1"], ["nulls", "n + 1"], ["leaves", "i"]] },
      ],
    };
  },
});
