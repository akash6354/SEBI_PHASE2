/**
 * Compute questions on B-tree capacity for order m (max children per node): a node holds at most m − 1 keys;
 * a non-root internal node has at least ⌈m / 2⌉ children, hence at least ⌈m / 2⌉ − 1 keys; a tree of height h
 * (levels 0..h) holds at most m^(h+1) − 1 keys. Wrong options are executed formula mutations: m keys per node,
 * ⌊m / 2⌋ for the minimum, and m^h − 1 (height counted in levels below the root only).
 */
import { formulaTemplate } from "@/lib/templates/kit";

export const template = formulaTemplate({
  id: "tpl-btree-capacity",
  nodeIds: ["ds.index.btree"],
  type: "compute",
  subconcepts: ["btree-order-keys", "btree-height"],
  salt: 4049,
  build(r, difficulty) {
    const m = r.pick(difficulty === "easy" ? [3, 4, 5] : [4, 5, 7, 9, 10, 11]);
    const h = { easy: 1, medium: 2, hard: 2, exam_plus: 3 }[difficulty];
    if (m % 2 === 0 && r.chance(0.5)) return null; // favour odd orders, where ⌈m/2⌉ and ⌊m/2⌋ differ
    return {
      params: { m, h },
      vars: [["m", m], ["h", h]],
      outs: [["maxKeys", "m - 1"], ["minChildren", "cdiv(m, 2)"], ["minKeys", "cdiv(m, 2) - 1"], ["treeMax", "pw(m, h + 1) - 1"]],
      stem: `A B-tree of order ${m} (at most ${m} children per node). The program prints the most keys a node can hold, the fewest children and keys of a non-root internal node, and the most keys a tree of height ${h} (levels 0..${h}) can hold. What is printed?`,
      explain: (answer) => `Max keys = ${m} − 1; min children = ⌈${m}/2⌉; min keys = ⌈${m}/2⌉ − 1; a full tree of height ${h} has (${m}^${h + 1} − 1)/(${m} − 1) nodes of ${m} − 1 keys = ${m}^${h + 1} − 1 keys. Output: ${answer}`,
      lineTags: [["m - 1", "btree-order-keys"], ["pw(m, h + 1)", "btree-height"]],
      mutations: [
        { tag: "btree-capacity-wrong", whyWrong: `This output lets a node hold ${m} keys. Order ${m} means up to ${m} CHILDREN, which separate ${m} − 1 keys.`, outs: [["maxKeys", "m"], ["minChildren", "cdiv(m, 2)"], ["minKeys", "cdiv(m, 2) - 1"], ["treeMax", "pw(m, h + 1)"]] },
        { tag: "btree-split-wrong", whyWrong: `This output uses ⌊${m}/2⌋ for the minimum fill. A split leaves each half with at least ⌈${m}/2⌉ children.`, outs: [["maxKeys", "m - 1"], ["minChildren", "m / 2"], ["minKeys", "m / 2 - 1"], ["treeMax", "pw(m, h + 1) - 1"]] },
        { tag: "btree-height-wrong", whyWrong: `This output counts only ${h} levels. Height ${h} with the root at level 0 means ${h + 1} levels, so the bound is ${m}^${h + 1} − 1.`, outs: [["maxKeys", "m - 1"], ["minChildren", "cdiv(m, 2)"], ["minKeys", "cdiv(m, 2) - 1"], ["treeMax", "pw(m, h) - 1"]] },
      ],
    };
  },
});
