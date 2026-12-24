/**
 * Compute questions on a positional string hash: for a three-letter word with character codes c1 c2 c3,
 * h = ((c1·B + c2)·B + c3) mod m, and the same for the reversed word. Wrong options are executed formula mutations:
 * the codes simply added (order ignored), the quotient taken instead of the remainder, and the weights applied
 * from the wrong end.
 */
import { formulaTemplate } from "@/lib/templates/kit";

const H = (a: string, b: string, c: string) => `((${a} * B + ${b}) * B + ${c}) % m`;

export const template = formulaTemplate({
  id: "tpl-string-hash-order",
  nodeIds: ["ds.hash.functions"],
  type: "compute",
  subconcepts: ["string-hashing", "division-method"],
  salt: 3557,
  build(r, difficulty) {
    const word = r.pick(["cat", "dog", "pen", "map", "sun", "key", "ink", "box", "net", "arm"]);
    const [c1, c2, c3] = [...word].map((ch) => ch.charCodeAt(0));
    if (c1 === c3) return null;
    const B = r.pick([31, 37, 33]);
    const m = { easy: 11, medium: 97, hard: 101, exam_plus: 1009 }[difficulty];
    return {
      params: { word, B, m },
      vars: [["c1", c1], ["c2", c2], ["c3", c3], ["B", B], ["m", m]],
      outs: [["h", H("c1", "c2", "c3")], ["hReversed", H("c3", "c2", "c1")]],
      stem: `The characters of "${word}" have codes ${c1}, ${c2}, ${c3}. A string hash computes h = ((c1·${B} + c2)·${B} + c3) mod ${m}. The program prints h for "${word}" and for its reverse "${[...word].reverse().join("")}". What is printed?`,
      explain: (answer) => `Each character's weight depends on its position (the first is multiplied by B twice), so reversing the word changes the hash. The division method keeps the remainder mod ${m}. Output: ${answer}`,
      lineTags: [["* B + ", "string-hashing"], ["% m", "division-method"]],
      mutations: [
        { tag: "string-hash-order-ignored", whyWrong: "This output adds the codes, so a word and its reverse always collide. A positional hash weights each character by its position.", outs: [["h", "(c1 + c2 + c3) % m"], ["hReversed", "(c3 + c2 + c1) % m"]] },
        { tag: "hash-mod-wrong", whyWrong: `This output keeps the quotient of the division by ${m}. The hash is the remainder.`, outs: [["h", "((c1 * B + c2) * B + c3) / m"], ["hReversed", "((c3 * B + c2) * B + c1) / m"]] },
        { tag: "rk-rolling-wrong", whyWrong: "This output gives the largest weight to the LAST character. In ((c1·B + c2)·B + c3) the first character is multiplied by B².", outs: [["h", "((c3 * B + c2) * B + c1) % m"], ["hReversed", "((c1 * B + c2) * B + c3) % m"]] },
      ],
    };
  },
});
