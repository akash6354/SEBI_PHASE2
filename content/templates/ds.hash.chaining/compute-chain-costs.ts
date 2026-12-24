/**
 * Compute questions on separate chaining: n keys in m buckets (n a multiple of m). The program prints the load
 * factor (average chain length), the comparisons for an unsuccessful search when keys are spread evenly, the
 * worst case when every key lands in one bucket, and the number of keys stored. Wrong options are executed
 * formula mutations: every chain assumed average even in the worst case, the search compared with all keys, and
 * colliding keys overwriting each other.
 */
import { formulaTemplate } from "@/lib/templates/kit";

export const template = formulaTemplate({
  id: "tpl-chain-costs",
  nodeIds: ["ds.hash.chaining"],
  type: "compute",
  subconcepts: ["chaining-load-factor", "chaining-search-cost", "chain-length"],
  salt: 7243,
  build(r, difficulty) {
    const m = r.int(...({ easy: [3, 5], medium: [5, 11], hard: [11, 31], exam_plus: [31, 101] } as Record<string, [number, number]>)[difficulty]);
    const per = r.int(2, 6);
    return {
      params: { m, n: m * per },
      vars: [["n", m * per], ["m", m]],
      outs: [["load", "n / m"], ["evenMiss", "n / m"], ["worstMiss", "n"], ["stored", "n"]],
      stem: `A hash table with separate chaining has ${m} buckets and holds ${m * per} distinct keys. The program prints the load factor, the comparisons for an unsuccessful search when the keys are spread evenly, the comparisons in the worst case (all keys in one bucket), and how many keys are stored. What is printed?`,
      explain: (answer) => `The load factor n/m is the AVERAGE chain length. An unsuccessful search scans one whole chain: n/m when spread evenly, n when everything collides. Chaining keeps every colliding key. Output: ${answer}`,
      lineTags: [["n / m", "chaining-load-factor"]],
      mutations: [
        { tag: "chain-length-average", whyWrong: "This output treats every chain as average length, even in the worst case. When all keys collide, one chain holds all n keys.", outs: [["load", "n / m"], ["evenMiss", "n / m"], ["worstMiss", "n / m"], ["stored", "n"]] },
        { tag: "chain-search-cost-wrong", whyWrong: "This output compares the key with every key in the table. A search scans only the one chain its key hashes to.", outs: [["load", "n / m"], ["evenMiss", "n"], ["worstMiss", "n"], ["stored", "n"]] },
        { tag: "chain-overwrite", whyWrong: "This output lets a colliding key replace the one already in its bucket. Chaining links every key into the bucket's list.", outs: [["load", "n / m"], ["evenMiss", "n / m"], ["worstMiss", "n"], ["stored", "m"]] },
      ],
    };
  },
});
