/**
 * Compute questions on the Rabin–Karp rolling hash for a window of 3 characters: H = (c1·D² + c2·D + c3) mod q,
 * the weight of the leaving character D² mod q, and the next window's hash after c1 leaves and c4 enters. Wrong
 * options are executed formula mutations: the leaving character not removed, no reduction mod q, and the codes
 * summed without weights.
 */
import { formulaTemplate } from "@/lib/templates/kit";

export const template = formulaTemplate({
  id: "tpl-rk-rolling",
  nodeIds: ["algo.pattern.rabin-karp"],
  type: "compute",
  subconcepts: ["rolling-hash", "rk-modulus"],
  salt: 6871,
  build(r, difficulty) {
    const text = r.pick(["abcd", "bcad", "dcba", "cabd", "acbd", "bdca"]);
    const [c1, c2, c3, c4] = [...text].map((ch) => ch.charCodeAt(0) - 96);
    const D = { easy: 10, medium: 10, hard: 26, exam_plus: 26 }[difficulty];
    const q = r.pick([13, 17, 101, 997]);
    return {
      params: { text, D, q },
      vars: [["c1", c1], ["c2", c2], ["c3", c3], ["c4", c4], ["D", D], ["q", q]],
      outs: [["H", "(c1 * D * D + c2 * D + c3) % q"], ["weight", "D * D % q"], ["next", "(c2 * D * D + c3 * D + c4) % q"]],
      stem: `Letters are coded a = 1, b = 2, …. The text is "${text}" and the window length is 3. With base D = ${D} and modulus q = ${q}, the program prints the hash of the first window (c1·D² + c2·D + c3) mod q, the weight D² mod q of the leaving character, and the hash after the window slides one place. What is printed?`,
      explain: (answer) => `Rolling: subtract c1·D², multiply by D, add c4, all mod q — the result equals hashing the new window directly. Output: ${answer}`,
      lineTags: [["c1 * D * D", "rolling-hash"], ["% q", "rk-modulus"]],
      mutations: [
        { tag: "rk-rolling-wrong", whyWrong: "This output shifts in the new character without removing the leaving one. The first character's term c1·D² must be subtracted before multiplying by D.", outs: [["H", "(c1 * D * D + c2 * D + c3) % q"], ["weight", "D * D % q"], ["next", "((c1 * D * D + c2 * D + c3) * D + c4) % q"]] },
        { tag: "rk-mod-forgotten", whyWrong: `This output never reduces mod ${q}. Rabin–Karp keeps every hash below q so the numbers stay small.`, outs: [["H", "c1 * D * D + c2 * D + c3"], ["weight", "D * D"], ["next", "c2 * D * D + c3 * D + c4"]] },
        { tag: "string-hash-order-ignored", whyWrong: "This output sums the letter codes with no weights, so every rearrangement of a window collides. Each position is weighted by a power of D.", outs: [["H", "(c1 + c2 + c3) % q"], ["weight", "D * D % q"], ["next", "(c2 + c3 + c4) % q"]] },
      ],
    };
  },
});
