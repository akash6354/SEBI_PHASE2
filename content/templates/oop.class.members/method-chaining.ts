/**
 * Output questions on method chaining. Each setter-like method changes a field and returns the object so calls can
 * be chained: Java/Python return this/self (the same object); C++ returns Counter& (a reference to *this). A
 * variant method plus_copy() returns a COPY in C++ (Counter by value) — in Java/Python it builds a new object — so
 * changes made after it in the chain land on the copy. The program prints the original's field after a chain and
 * the value at the end of the chain. Wrong options print what each misreading predicts.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg, literal } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type P = { s: number; a: number; b: number; c: number };

function program(lang: Lang, p: P): string {
  if (lang === "python") {
    return [
      "class Counter:",
      "    def __init__(self, v):",
      "        self.v = v",
      "    def add(self, k):",
      "        self.v += k",
      "        return self",
      "    def plus_copy(self, k):",
      "        return Counter(self.v + k)",
      `x = Counter(${p.s})`,
      `y = x.add(${p.a}).plus_copy(${p.b}).add(${p.c})`,
      "print(x.v, y.v, x is y)",
    ].join("\n");
  }
  if (lang === "java") {
    const extra = [
      "    static class Counter {",
      "        int v;",
      "        Counter(int v) { this.v = v; }",
      "        Counter add(int k) { v += k; return this; }",
      "        Counter plusCopy(int k) { return new Counter(v + k); }",
      "    }",
    ].join("\n");
    return javaProg([`Counter x = new Counter(${p.s});`, `Counter y = x.add(${p.a}).plusCopy(${p.b}).add(${p.c});`, 'System.out.println(x.v + " " + y.v + " " + (x == y));'], extra);
  }
  const extra = [
    "struct Counter {",
    "    int v;",
    "    explicit Counter(int start) : v(start) {}",
    "    Counter &add(int k) { v += k; return *this; }",
    "    Counter plusCopy(int k) const { return Counter(v + k); }",
    "};",
  ].join("\n");
  return cppProg([`Counter x(${p.s});`, `Counter y = x.add(${p.a}).plusCopy(${p.b}).add(${p.c});`, 'std::cout << std::boolalpha << x.v << " " << y.v << " " << (&x == &y) << std::endl;'], extra);
}

export const template: Template = {
  id: "tpl-method-chaining",
  version: "1",
  nodeIds: ["oop.class.members"],
  type: "output",
  subconcepts: ["this-self", "method-call-binding", "object-creation-new"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 3307);
    const difficulty = difficultyOf(seed);
    const p: P = { s: r.int(0, 9) * (difficulty === "easy" ? 0 : 1), a: r.int(1, 9), b: r.int(10, 40), c: r.int(100, 300) };
    const { s, a, b, c } = p;
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p);
      lineTags[l] = tagLines(code[l]!, [["return this", "this-self"], ["return self", "this-self"], ["return *this", "this-self"], ["plusCopy(", "method-call-binding"], ["plus_copy(", "method-call-binding"], ["new Counter", "object-creation-new"]]);
    }
    const B = (l: Lang, v: boolean) => (l === "python" ? (v ? "True" : "False") : v ? "true" : "false");
    const lit = (f: (l: Lang) => string) => Object.fromEntries(LANGS3.map((l) => [l, literal(l, f(l))]));
    return {
      params: p,
      stem: `Counter(v) has add(k), which adds k to v and returns the same object, and plus_copy(k) (plusCopy), which returns a NEW counter holding v + k. With x = Counter(${s}) and y = x.add(${a}).plus_copy(${b}).add(${c}), the program prints x's value, y's value and whether x and y are the same object. What is printed?`,
      difficulty,
      watchedVars: ["x.v", "y.v"],
      code,
      lineTags,
      mutations: [
        { tag: "this-refers-to-class", whyWrong: "This output lets the whole chain act on x. After plus_copy the chain continues on the NEW object, so the last add changes y only.", code: lit((l) => `${s + a + c} ${s + a + b + c} ${B(l, false)}`) },
        { tag: "cpp-return-copy", whyWrong: "This output treats add as returning a copy, so x never changes. add returns the object itself (this / self / *this by reference), so x gains the first amount.", code: lit((l) => `${s} ${s + a + b + c} ${B(l, false)}`) },
        { tag: "object-creation-confused", whyWrong: "This output treats plus_copy as updating x in place and returning it, so x and y are one object. It creates a separate counter.", code: lit((l) => `${s + a + b + c} ${s + a + b + c} ${B(l, true)}`) },
      ],
      explain: (answer) => `x.add(${a}) changes x and returns x; plus_copy(${b}) makes a new counter with ${s + a + b}; the final add(${c}) changes that new counter. Output: ${answer}`,
    };
  },
};
