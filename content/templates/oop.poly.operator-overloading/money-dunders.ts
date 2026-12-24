/**
 * Trace questions on Python operator overloading: Money defines __add__ (adding a fixed fee), __eq__ on value,
 * __lt__, __str__ and __repr__. The program prints c = a + b, [c], a == Money(A), a < b and a is Money(A).
 * Wrong options are executed mutations: == left as identity (no __eq__), __str__ used inside the list, and +
 * taken to ignore the user-defined method.
 */
import { programTemplate } from "@/lib/templates/kit";

type P = { A: number; B: number; fee: number };

function program(_lang: string, p: P, mut: string | null): string {
  return [
    "class Money:",
    "    def __init__(self, v):",
    "        self.v = v",
    "",
    "    def __add__(self, o):",
    mut === "plainAdd" ? "        return Money(self.v + o.v)" : `        return Money(self.v + o.v + ${p.fee})`,
    ...(mut === "identityEq" ? [] : ["", "    def __eq__(self, o):", "        return self.v == o.v"]),
    "",
    "    def __lt__(self, o):",
    "        return self.v < o.v",
    "",
    "    def __str__(self):",
    '        return "Rs" + str(self.v)',
    "",
    "    def __repr__(self):",
    mut === "strInList" ? '        return "Rs" + str(self.v)' : '        return "Money(" + str(self.v) + ")"',
    "",
    "",
    `a, b = Money(${p.A}), Money(${p.B})`,
    "c = a + b",
    `print(c, [c], a == Money(${p.A}), a < b, a is Money(${p.A}))`,
  ].join("\n");
}

export const template = programTemplate<P>({
  id: "tpl-money-dunders",
  nodeIds: ["oop.poly.operator-overloading"],
  type: "trace",
  subconcepts: ["python-dunder-methods", "str-repr"],
  languages: ["python"],
  salt: 4423,
  build(r) {
    const A = r.int(10, 60);
    let B = r.int(10, 60);
    if (B === A) B += 7;
    return { A, B, fee: r.int(1, 5) };
  },
  program,
  stem: (p) => `class Money defines __add__ returning Money(self.v + o.v + ${p.fee}), __eq__ comparing v, __lt__ comparing v, __str__ giving "Rs<v>" and __repr__ giving "Money(<v>)". With a, b = Money(${p.A}), Money(${p.B}) and c = a + b, the program prints c, [c], a == Money(${p.A}), a < b and a is Money(${p.A}). What is printed?`,
  watchedVars: ["a", "b", "c"],
  lineTags: [["def __add__", "python-dunder-methods"], ["def __repr__", "str-repr"]],
  mutations: (p) => [
    { mut: "identityEq", tag: "eq-identity-default", whyWrong: `This output compares identity for ==. Money defines __eq__ on the value, so a == Money(${p.A}) is True; only 'is' compares identity.` },
    { mut: "strInList", tag: "str-repr-confused", whyWrong: "This output shows the list element with __str__. Printing a list uses repr() for its elements: Money(...)." },
    { mut: "plainAdd", tag: "operator-not-called", whyWrong: `This output adds the values directly. a + b calls Money.__add__, which also adds the fee of ${p.fee}.` },
  ],
  explain: (p, answer) => `+ calls __add__ (with the fee), print uses __str__, a list shows its items with __repr__, == calls __eq__, and 'is' is always identity. Output: ${answer}`,
});
