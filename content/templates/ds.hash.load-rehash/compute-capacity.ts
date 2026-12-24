/**
 * Compute questions on load factor and doubling: a table starts with cap0 buckets (a multiple of 4) and doubles
 * just before an insert would push the load factor above 0.75; a resize re-inserts every key already stored
 * (3/4 of the old capacity). After n inserts the program prints the number of resizes, the final bucket count,
 * the final load factor as a whole percentage, and the total keys moved by resizes. Wrong options are executed
 * formula mutations: resizing only when keys exceed buckets (threshold 1), the inverted load factor, and
 * re-hashing every key on every insert.
 */
import { formulaTemplate } from "@/lib/templates/kit";

const K = "clog2(cdiv(4 * n, 3 * cap0))";
const K1 = "clog2(cdiv(n, cap0))";

export const template = formulaTemplate({
  id: "tpl-rehash-capacity",
  nodeIds: ["ds.hash.load-rehash"],
  type: "compute",
  subconcepts: ["load-factor", "rehash-threshold", "table-resize", "rehash-cost-amortized"],
  salt: 9241,
  build(r, difficulty) {
    const cap0 = r.pick([4, 8, 16]);
    const n = r.int(cap0 + 1, { easy: 2 * cap0, medium: 4 * cap0, hard: 8 * cap0, exam_plus: 20 * cap0 }[difficulty]);
    return {
      params: { cap0, n },
      vars: [["cap0", cap0], ["n", n]],
      outs: [["resizes", K], ["buckets", `cap0 * pw(2, ${K})`], ["loadPct", `100 * n / (cap0 * pw(2, ${K}))`], ["moved", `3 * cap0 * (pw(2, ${K}) - 1) / 4`]],
      stem: `A hash table starts with ${cap0} buckets. Just before an insert would push the load factor (keys / buckets) above 0.75, it doubles its buckets and re-inserts every key it already holds. After ${n} keys are inserted, the program prints the number of resizes, the number of buckets, the load factor as a whole percentage, and the total number of keys moved by resizes. What is printed?`,
      explain: (answer) => `Keep doubling until 4·${n} ≤ 3·buckets. A resize of a table with c buckets happens when it holds 3c/4 keys, and moves them all, so the moves add up to 3/4·(${cap0} + 2·${cap0} + …) < 1.5·n: amortised O(1) per insert. Output: ${answer}`,
      lineTags: [["cdiv(4 * n, 3 * cap0)", "rehash-threshold"], ["100 * n", "load-factor"]],
      mutations: [
        { tag: "threshold-miscount", whyWrong: "This output resizes only when the keys exceed the buckets (load factor 1). The threshold here is 0.75.", outs: [["resizes", K1], ["buckets", `cap0 * pw(2, ${K1})`], ["loadPct", `100 * n / (cap0 * pw(2, ${K1}))`], ["moved", `cap0 * (pw(2, ${K1}) - 1)`]] },
        { tag: "load-factor-inverted", whyWrong: "This output divides buckets by keys. The load factor is keys / buckets.", outs: [["resizes", K], ["buckets", `cap0 * pw(2, ${K})`], ["loadPct", `100 * (cap0 * pw(2, ${K})) / n`], ["moved", `3 * cap0 * (pw(2, ${K}) - 1) / 4`]] },
        { tag: "rehash-cost-quadratic", whyWrong: "This output re-inserts every stored key on every insert. Keys move only when the table doubles, which keeps the total linear in n.", outs: [["resizes", K], ["buckets", `cap0 * pw(2, ${K})`], ["loadPct", `100 * n / (cap0 * pw(2, ${K}))`], ["moved", "n * (n - 1) / 2"]] },
      ],
    };
  },
});
