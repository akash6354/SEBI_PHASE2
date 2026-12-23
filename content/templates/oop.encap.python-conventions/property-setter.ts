/**
 * Output questions (Python) on a property with a validating setter. Account.balance reads self._balance; the
 * setter clamps negative values to 0 and counts how many times it ran. Writing a.balance = v goes through the
 * setter; writing a._balance = v bypasses it (the underscore is only a convention). The program prints the
 * balance after each step and the setter count. Wrong options print what each misreading predicts: the setter
 * skipped for property assignment, the underscore attribute treated as private (assignment ignored), and the
 * property value cached from the first read.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { MEDIUM_SEEDS, difficultyOf, literal } from "@/lib/templates/kit";

type Step = ["prop" | "raw", number];
type P = { start: number; steps: Step[] };

function program(p: P): string {
  return [
    "class Account:",
    "    def __init__(self, start):",
    "        self.sets = 0",
    "        self.balance = start",
    "    @property",
    "    def balance(self):",
    "        return self._balance",
    "    @balance.setter",
    "    def balance(self, v):",
    "        self.sets += 1",
    "        self._balance = max(v, 0)",
    `a = Account(${p.start})`,
    "seen = []",
    ...p.steps.flatMap(([k, v]) => [k === "prop" ? `a.balance = ${v}` : `a._balance = ${v}`, "seen.append(a.balance)"]),
    'print(",".join(map(str, seen)), "sets=" + str(a.sets))',
  ].join("\n");
}

export const template: Template = {
  id: "tpl-property-setter",
  version: "1",
  nodeIds: ["oop.encap.python-conventions"],
  type: "output",
  subconcepts: ["property-decorator", "single-underscore", "information-hiding"],
  languages: ["python"],
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 8429);
    const difficulty = difficultyOf(seed);
    const n = { easy: 3, medium: 3, hard: 4, exam_plus: 5 }[difficulty];
    const steps: Step[] = Array.from({ length: n }, () => [r.chance(0.6) ? "prop" : "raw", r.int(-20, 50)] as Step);
    if (!steps.some(([k, v]) => k === "prop" && v < 0)) steps[0] = ["prop", -r.int(1, 20)];
    if (!steps.some(([k]) => k === "raw")) steps[n - 1] = ["raw", -r.int(1, 20)];
    const p: P = { start: r.int(-10, 30), steps };
    const code = { python: program(p) };
    const lineTags = { python: tagLines(code.python, [["@balance.setter", "property-decorator"], ["a._balance =", "single-underscore"], ["max(v, 0)", "information-hiding"]]) };
    const sim = (o: { noSetter?: boolean; rawIgnored?: boolean; cached?: boolean }) => {
      let bal = o.noSetter ? p.start : Math.max(p.start, 0), sets = o.noSetter ? 0 : 1;
      const seen: number[] = [];
      let first: number | null = null;
      for (const [k, v] of steps) {
        if (k === "prop") { if (o.noSetter) bal = v; else { bal = Math.max(v, 0); sets++; } }
        else if (!o.rawIgnored) bal = v;
        if (o.cached && first === null) first = bal;
        seen.push(o.cached ? first! : bal);
      }
      return `${seen.join(",")} sets=${sets}`;
    };
    const lit = (t: string) => ({ python: literal("python", t) });
    return {
      params: p,
      stem: `Account's balance is a property: reading returns self._balance; the setter counts itself in self.sets and stores max(v, 0). __init__ sets self.balance = start. With a = Account(${p.start}) and the steps ${steps.map(([k, v]) => (k === "prop" ? `a.balance = ${v}` : `a._balance = ${v}`)).join(", ")}, the program records a.balance after each step and prints the values and a.sets. What is printed?`,
      difficulty,
      watchedVars: ["a._balance", "a.sets"],
      code,
      lineTags,
      mutations: [
        { tag: "property-cached-assumed", whyWrong: "This output treats the property as plain storage, so the setter never runs. Assigning to a property calls its setter (including the assignment in __init__).", code: lit(sim({ noSetter: true })) },
        { tag: "python-private-enforced", whyWrong: "This output ignores the assignments to a._balance, as if the underscore made it private. It is only a convention: the attribute is changed directly, bypassing the setter.", code: lit(sim({ rawIgnored: true })) },
        { tag: "information-hiding-missed", whyWrong: "This output keeps returning the first value read. A property getter runs on every read, so it reflects every change.", code: lit(sim({ cached: true })) },
      ],
      explain: (answer) => `a.balance = v runs the setter (clamping and counting); a._balance = v writes the field directly, even a negative value. Output: ${answer}`,
    };
  },
};
