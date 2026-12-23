/**
 * Compute questions on 1-D array address calculation with a lower bound: addr(A[i]) = B + (i − L) × w, and the
 * reverse: index of the element at address X = (X − B) / w + L. The program prints both.
 * Wrong options are executed formula mutations: the lower bound ignored, (i − L + 1) used, the element size
 * forgotten, and the base address forgotten in the reverse calculation.
 */
import { formulaTemplate } from "@/lib/templates/kit";

export const template = formulaTemplate({
  id: "tpl-address-1d",
  nodeIds: ["ds.index.address"],
  type: "compute",
  subconcepts: ["address-1d", "lower-bound-offset", "element-size", "index-from-address"],
  salt: 1301,
  build(r, difficulty) {
    const B = r.int(10, 90) * 10, L = difficulty === "easy" ? 0 : r.pick([1, 5, -3, 10, 100]), w = r.pick([2, 4, 8]);
    const i = L + r.int(2, 12), j = L + r.int(2, 12);
    const X = B + (j - L) * w;
    return {
      params: { B, L, w, i, X },
      vars: [["B", B], ["L", L], ["w", w], ["i", i], ["X", X]],
      outs: [["addr", "B + (i - L) * w"], ["index", "(X - B) / w + L"]],
      stem: `An array A[${L}..] starts at base address ${B}; each element takes ${w} bytes. The program prints the address of A[${i}] and the index of the element stored at address ${X}. What is printed?`,
      explain: (answer) => `addr = ${B} + (${i} − ${L}) × ${w}; index = (${X} − ${B}) / ${w} + ${L}. Output: ${answer}`,
      lineTags: [["B + (i - L) * w", "address-1d"], ["(X - B) / w + L", "index-from-address"]],
      mutations: [
        { tag: "lower-bound-ignored", whyWrong: `This output treats the array as starting at index 0. With lower bound ${L}, element i is i − ${L} places from the start.`, outs: [["addr", "B + i * w"], ["index", "(X - B) / w"]] },
        { tag: "address-off-by-one", whyWrong: "This output counts (i − L + 1) elements before A[i]. The first element is AT the base address, so A[i] has exactly i − L elements before it.", outs: [["addr", "B + (i - L + 1) * w"], ["index", "(X - B) / w + L - 1"]] },
        { tag: "address-size-forgotten", whyWrong: `This output adds the element count but not its size: each element takes ${w} bytes.`, outs: [["addr", "B + (i - L)"], ["index", "(X - B) + L"]] },
        { tag: "address-base-forgotten", whyWrong: "This output leaves out the base address: positions are measured from B.", outs: [["addr", "(i - L) * w"], ["index", "X / w + L"]] },
      ],
    };
  },
});
