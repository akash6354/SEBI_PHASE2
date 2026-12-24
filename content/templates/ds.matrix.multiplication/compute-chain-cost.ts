/**
 * Compute questions on the cost of multiplying three matrices A (p×q), B (q×r), C (r×s) in the two possible
 * orders, and the dimensions of the result. Wrong options are executed formula mutations: counting result
 * entries instead of scalar multiplications, adding instead of multiplying dimensions, and wrong result
 * dimensions.
 */
import { formulaTemplate } from "@/lib/templates/kit";

export const template = formulaTemplate({
  id: "tpl-matmul-chain-cost",
  nodeIds: ["ds.matrix.multiplication"],
  type: "compute",
  subconcepts: ["matmul-cost", "matmul-dimensions"],
  salt: 7333,
  build(r, difficulty) {
    const hi = { easy: 6, medium: 12, hard: 30, exam_plus: 60 }[difficulty];
    const [p, q, rr, s] = [r.int(2, hi), r.int(2, hi), r.int(2, hi), r.int(2, hi)];
    if (new Set([p, q, rr, s]).size < 4) return null;
    return {
      params: { p, q, r: rr, s },
      vars: [["p", p], ["q", q], ["r", rr], ["s", s]],
      outs: [["abFirst", "p * q * r + p * r * s"], ["bcFirst", "q * r * s + p * q * s"], ["rows", "p"], ["cols", "s"]],
      stem: `A is ${p}×${q}, B is ${q}×${rr} and C is ${rr}×${s}. The program prints the number of scalar multiplications for (AB)C and for A(BC), then the rows and columns of the product. What is printed?`,
      explain: (answer) => `An x×y times y×z product costs x·y·z multiplications and gives x×z. (AB)C = ${p}·${q}·${rr} + ${p}·${rr}·${s}; A(BC) = ${q}·${rr}·${s} + ${p}·${q}·${s}; the result is ${p}×${s}. Output: ${answer}`,
      lineTags: [["p * q * r", "matmul-cost"], ["\"rows=\"", "matmul-dimensions"], ["'rows='", "matmul-dimensions"]],
      mutations: [
        { tag: "matmul-cost-wrong", whyWrong: "This output counts the entries of each product. Every entry also needs y multiplications (the shared dimension).", outs: [["abFirst", "p * r + p * s"], ["bcFirst", "q * s + p * s"], ["rows", "p"], ["cols", "s"]] },
        { tag: "complexity-miscount", whyWrong: "This output uses the wrong intermediate for the second product. After AB the intermediate is p×r, so the second step costs p·r·s; after BC it is q×s, so A(BC) costs p·q·s.", outs: [["abFirst", "p * q * r + q * r * s"], ["bcFirst", "q * r * s + p * r * s"], ["rows", "p"], ["cols", "s"]] },
        { tag: "matmul-dims-wrong", whyWrong: "This output takes the inner dimensions for the result. An x×y times y×z product is x×z: the outer dimensions.", outs: [["abFirst", "p * q * r + p * r * s"], ["bcFirst", "q * r * s + p * q * s"], ["rows", "q"], ["cols", "r"]] },
      ],
    };
  },
});
