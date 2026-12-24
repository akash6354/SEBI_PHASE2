/**
 * Compute questions on left rotation by d of an n-element array (d > n): the effective rotation d mod n, the
 * new index of the element now at index p, and the swaps made by the three-reversal method (reverse the first
 * d', the rest, then all). Wrong options are executed formula mutations: rotating right, not reducing d, and
 * counting moved elements instead of swaps.
 */
import { formulaTemplate } from "@/lib/templates/kit";

export const template = formulaTemplate({
  id: "tpl-rotate-reversal-cost",
  nodeIds: ["ds.array.rotation-reversal"],
  type: "compute",
  subconcepts: ["rotate-mod-n", "rotation-by-reversal", "rotate-left-right"],
  salt: 6299,
  build(r, difficulty) {
    const n = r.int(...({ easy: [5, 8], medium: [9, 20], hard: [21, 100], exam_plus: [101, 1000] } as Record<string, [number, number]>)[difficulty]);
    const d = n * r.int(1, 3) + r.int(1, n - 1);
    const p = r.int(0, n - 1);
    if ((2 * (d % n)) % n === 0) return null;
    return {
      params: { n, d, p },
      vars: [["n", n], ["d", d], ["p", p]],
      outs: [["effective", "d % n"], ["newIndex", "(p - d % n + n) % n"], ["swaps", "(d % n) / 2 + (n - d % n) / 2 + n / 2"]],
      stem: `An array of ${n} elements is rotated LEFT by ${d} using three reversals (first d', then the rest, then the whole array, where d' is the reduced rotation). The program prints d', the new index of the element now at index ${p}, and the total number of swaps. What is printed?`,
      explain: (answer) => `Rotating by n is a no-op, so d' = d mod n. A left rotation moves index p to (p − d' + n) mod n. Reversing a block of length L takes ⌊L/2⌋ swaps. Output: ${answer}`,
      lineTags: [["d % n", "rotate-mod-n"], ["n / 2", "rotation-by-reversal"]],
      mutations: [
        { tag: "rotate-direction-confused", whyWrong: "This output rotates RIGHT: elements move to higher indices. A left rotation moves index p to p − d'.", outs: [["effective", "d % n"], ["newIndex", "(p + d % n) % n"], ["swaps", "(d % n) / 2 + (n - d % n) / 2 + n / 2"]] },
        { tag: "rotate-mod-wrong", whyWrong: `This output keeps d = ${d}. Rotating by a multiple of ${n} changes nothing, so reduce d mod n first.`, outs: [["effective", "d"], ["newIndex", "(p - d % n + n) % n"], ["swaps", "(d % n) / 2 + (n - d % n) / 2 + n / 2"]] },
        { tag: "reverse-swap-wrong", whyWrong: "This output counts every element of each reversed block. Reversing L elements needs only ⌊L/2⌋ swaps.", outs: [["effective", "d % n"], ["newIndex", "(p - d % n + n) % n"], ["swaps", "(d % n) + (n - d % n) + n"]] },
      ],
    };
  },
});
