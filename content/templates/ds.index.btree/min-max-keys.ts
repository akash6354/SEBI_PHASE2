/**
 * Compute questions on the fewest and most keys a B-tree of order m (max children) and height h (levels 0..h) can
 * hold. Most: every node full, m^(h+1) − 1 keys. Fewest: the root has 1 key (2 children) and every other node the
 * minimum ⌈m/2⌉ − 1 keys, which gives 2·⌈m/2⌉^h − 1 keys. Wrong options are executed formula mutations: ⌊m/2⌋ for
 * the minimum fill, the root held to the minimum fill as well, and the height counted as h levels.
 */
import { formulaTemplate } from "@/lib/templates/kit";

export const template = formulaTemplate({
  id: "tpl-btree-min-max-keys",
  nodeIds: ["ds.index.btree"],
  type: "compute",
  subconcepts: ["btree-height", "btree-order-keys"],
  salt: 4153,
  build(r, difficulty) {
    const m = r.pick([3, 5, 7, 9, 4, 6]), h = { easy: 1, medium: 2, hard: 2, exam_plus: 3 }[difficulty];
    if (m % 2 === 0 && r.chance(0.5)) return null;
    return {
      params: { m, h },
      vars: [["m", m], ["h", h]],
      outs: [["fewest", "2 * pw(cdiv(m, 2), h) - 1"], ["most", "pw(m, h + 1) - 1"]],
      stem: `A B-tree of order ${m} (at most ${m} children per node) has height ${h} (levels 0..${h}). The root may have as few as 2 children; every other node has at least ⌈${m}/2⌉ children. The program prints the fewest and the most keys such a tree can hold. What is printed?`,
      explain: (answer) => `Fewest: 2 nodes on level 1, each level below multiplies by ⌈${m}/2⌉; the leaves count 2·⌈${m}/2⌉^${h - 1}, which leads to 2·⌈${m}/2⌉^${h} − 1 keys. Most: ${m}^${h + 1} − 1. Output: ${answer}`,
      lineTags: [["cdiv(m, 2)", "btree-order-keys"], ["pw(m, h + 1)", "btree-height"]],
      mutations: [
        { tag: "btree-split-wrong", whyWrong: `This output uses ⌊${m}/2⌋ as the minimum number of children. After a split each node keeps at least ⌈${m}/2⌉ children.`, outs: [["fewest", "2 * pw(m / 2, h) - 1"], ["most", "pw(m, h + 1) - 1"]] },
        { tag: "btree-root-minimum", whyWrong: "This output holds the root to the same minimum as other nodes. The root is allowed to have just 2 children (1 key).", outs: [["fewest", "pw(cdiv(m, 2), h + 1) - 1"], ["most", "pw(m, h + 1) - 1"]] },
        { tag: "btree-height-wrong", whyWrong: `This output counts only ${h} levels. Height ${h} with the root at level 0 has ${h + 1} levels.`, outs: [["fewest", "2 * pw(cdiv(m, 2), h - 1) - 1"], ["most", "pw(m, h) - 1"]] },
      ],
    };
  },
});
