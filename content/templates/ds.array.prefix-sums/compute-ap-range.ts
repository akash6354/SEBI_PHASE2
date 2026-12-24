/**
 * Compute questions on a shifted prefix array (p[0] = 0, p[k] = a[0] + … + a[k − 1]) over an arithmetic sequence
 * a[i] = c + d·i, so every value has a closed form. The program prints p[r + 1], p[l], the range sum a[l..r]
 * = p[r + 1] − p[l], and the operations for building p once and answering q queries. Wrong options are executed
 * formula mutations: p[r] − p[l] (end element dropped), p storing a[i] instead of running totals, and a rebuild
 * per query.
 */
import { formulaTemplate } from "@/lib/templates/kit";

const PR1 = "((r + 1) * c + d * (r + 1) * r / 2)";
const PL = "(l * c + d * l * (l - 1) / 2)";
const PR = "(r * c + d * r * (r - 1) / 2)";

export const template = formulaTemplate({
  id: "tpl-prefix-ap-range",
  nodeIds: ["ds.array.prefix-sums"],
  type: "compute",
  subconcepts: ["prefix-sum-build", "range-sum-query", "prefix-off-by-one"],
  salt: 4637,
  build(r, difficulty) {
    const n = r.int(...({ easy: [6, 10], medium: [11, 30], hard: [31, 200], exam_plus: [201, 5000] } as Record<string, [number, number]>)[difficulty]);
    const c = r.int(1, 9);
    const d = r.int(1, 5);
    const l = r.int(1, n - 3);
    const rr = r.int(l + 1, n - 1);
    const q = r.int(2, 9);
    return {
      params: { n, c, d, l, r: rr, q },
      vars: [["c", c], ["d", d], ["n", n], ["l", l], ["r", rr], ["q", q]],
      outs: [["pR1", PR1], ["pL", PL], ["sum", `${PR1} - ${PL}`], ["ops", "n + q"]],
      stem: `a has ${n} elements with a[i] = ${c} + ${d}·i (i = 0 … ${n - 1}). A prefix array p has p[0] = 0 and p[k] = a[0] + … + a[k − 1]. The program prints p[${rr} + 1], p[${l}], the sum of a[${l}..${rr}] (inclusive), and the operations to build p once (n additions) and answer ${q} range queries (one subtraction each). What is printed?`,
      explain: (answer) => `With p shifted by one, sum(a[l..r]) = p[r + 1] − p[l]. Building p costs n additions, and every query after that is one subtraction. Output: ${answer}`,
      lineTags: [["(r + 1) * c", "prefix-sum-build"], ["\"sum=\"", "range-sum-query"]],
      mutations: [
        { tag: "prefix-index-shift", whyWrong: "This output uses p[r] − p[l]. With p[0] = 0, p[r] stops before a[r], so the last element of the range is dropped.", outs: [["pR1", PR1], ["pL", PL], ["sum", `${PR} - ${PL}`], ["ops", "n + q"]] },
        { tag: "prefix-not-accumulated", whyWrong: "This output stores a[i] in p instead of the running total, so the difference is just a[r + 1] − a[l].", outs: [["pR1", "c + d * (r + 1)"], ["pL", "c + d * l"], ["sum", "d * (r + 1 - l)"], ["ops", "n + q"]] },
        { tag: "prefix-cost-wrong", whyWrong: "This output rebuilds the prefix array for every query. It is built once; each query is then O(1).", outs: [["pR1", PR1], ["pL", PL], ["sum", `${PR1} - ${PL}`], ["ops", "n * q"]] },
      ],
    };
  },
});
