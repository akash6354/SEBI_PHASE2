/**
 * Compute questions on open-addressing probe sequences in a table of prime size m: for key k, h = k mod m, and the
 * i-th probe is (h + i) mod m (linear), (h + i²) mod m (quadratic) and (h + i·h2) mod m with h2 = R − (k mod R)
 * (double hashing, never 0). Wrong options are executed formula mutations: the quadratic step not reduced mod m,
 * a second hash that can be 0, and the quotient k / m used as the home slot.
 */
import { formulaTemplate } from "@/lib/templates/kit";

export const template = formulaTemplate({
  id: "tpl-probe-positions",
  nodeIds: ["ds.hash.open-addressing"],
  type: "compute",
  subconcepts: ["linear-probing", "quadratic-probing", "double-hashing", "probe-sequence"],
  salt: 5743,
  build(r, difficulty) {
    const m = r.pick([7, 11, 13, 17, 19, 23]);
    const R = r.pick([3, 5, 7].filter((x) => x < m));
    const k = r.int(m + 1, { easy: 60, medium: 150, hard: 400, exam_plus: 999 }[difficulty]);
    const i = r.int(2, 5);
    if (k % R === 0) return null;
    if ((k % m) + i * i < m) return null;
    return {
      params: { m, R, k, i },
      vars: [["k", k], ["m", m], ["R", R], ["i", i]],
      outs: [["home", "k % m"], ["linear", "(k % m + i) % m"], ["quadratic", "(k % m + i * i) % m"], ["double", "(k % m + i * (R - k % R)) % m"]],
      stem: `A table has m = ${m} slots. For key ${k}, h = k mod ${m}; the double-hashing step is h2 = ${R} − (k mod ${R}). The program prints the home slot and the slot of probe i = ${i} under linear (h + i), quadratic (h + i²) and double hashing (h + i·h2), all mod ${m}. What is printed?`,
      explain: (answer) => `Every probe position is reduced mod m. Linear steps by 1, quadratic by i², double hashing by i·h2, where h2 = R − (k mod R) can never be 0. Output: ${answer}`,
      lineTags: [["(k % m + i) % m", "linear-probing"], ["i * i", "quadratic-probing"], ["R - k % R", "double-hashing"]],
      mutations: [
        { tag: "hash-probe-step", whyWrong: `This output forgets to wrap the quadratic probe. (h + i²) must be reduced mod ${m} to stay inside the table.`, outs: [["home", "k % m"], ["linear", "(k % m + i) % m"], ["quadratic", "k % m + i * i"], ["double", "(k % m + i * (R - k % R)) % m"]] },
        { tag: "double-hash-step-zero", whyWrong: `This output uses k mod ${R} as the second hash. That can be 0, which would leave the probe stuck; the step is ${R} − (k mod ${R}).`, outs: [["home", "k % m"], ["linear", "(k % m + i) % m"], ["quadratic", "(k % m + i * i) % m"], ["double", "(k % m + i * (k % R)) % m"]] },
        { tag: "hash-mod-wrong", whyWrong: `This output takes the quotient k / ${m} as the home slot. The division method uses the remainder k mod ${m}.`, outs: [["home", "k / m"], ["linear", "(k / m + i) % m"], ["quadratic", "(k / m + i * i) % m"], ["double", "(k / m + i * (R - k % R)) % m"]] },
      ],
    };
  },
});
