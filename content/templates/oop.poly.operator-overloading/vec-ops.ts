/**
 * Output questions on user-defined operators. V(x, y) defines + (component-wise), == (component equality),
 * < by squared length, and text forms. C++ uses operator+, operator==, operator< and operator<<; Python uses
 * __add__, __eq__, __lt__, __str__ and a different __repr__ (shown inside a list); Java has no operator
 * overloading, so the same behaviour is written as plus(), equals(), less() and toString().
 * The program prints a + b, [a + b], a == (an equal new object), identity of those two, and a < b — with a, b
 * chosen so that "<" by squared length and by x-first comparison disagree.
 * The answer comes from execution; wrong options print what each misreading predicts.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg, literal } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type P = { ax: number; ay: number; bx: number; by: number };

function program(lang: Lang, v: P): string {
  if (lang === "python") {
    return [
      "class V:",
      "    def __init__(self, x, y):",
      "        self.x, self.y = x, y",
      "    def __add__(self, o):",
      "        return V(self.x + o.x, self.y + o.y)",
      "    def __eq__(self, o):",
      "        return self.x == o.x and self.y == o.y",
      "    def __lt__(self, o):",
      "        return self.x ** 2 + self.y ** 2 < o.x ** 2 + o.y ** 2",
      "    def __str__(self):",
      '        return f"({self.x}, {self.y})"',
      "    def __repr__(self):",
      '        return f"V({self.x}, {self.y})"',
      "",
      `a, b = V(${v.ax}, ${v.ay}), V(${v.bx}, ${v.by})`,
      `d = V(${v.ax}, ${v.ay})`,
      "c = a + b",
      "print(c, [c], a == d, a is d, a < b)",
    ].join("\n");
  }
  if (lang === "java") {
    const extra = [
      "    static class V {",
      "        final int x, y;",
      "        V(int x, int y) { this.x = x; this.y = y; }",
      "        V plus(V o) { return new V(x + o.x, y + o.y); }",
      "        boolean less(V o) { return x * x + y * y < o.x * o.x + o.y * o.y; }",
      "        @Override public boolean equals(Object o) { return o instanceof V && ((V) o).x == x && ((V) o).y == y; }",
      "        @Override public int hashCode() { return 31 * x + y; }",
      '        @Override public String toString() { return "(" + x + ", " + y + ")"; }',
      "    }",
    ].join("\n");
    return javaProg([
      `V a = new V(${v.ax}, ${v.ay}), b = new V(${v.bx}, ${v.by});`,
      `V d = new V(${v.ax}, ${v.ay});`,
      "V c = a.plus(b);",
      'System.out.println(c + " " + List.of(c) + " " + a.equals(d) + " " + (a == d) + " " + a.less(b));',
    ], extra, "import java.util.List;");
  }
  const extra = [
    "struct V {",
    "    int x, y;",
    "    V operator+(const V &o) const { return {x + o.x, y + o.y}; }",
    "    bool operator==(const V &o) const { return x == o.x && y == o.y; }",
    "    bool operator<(const V &o) const { return x * x + y * y < o.x * o.x + o.y * o.y; }",
    "};",
    'std::ostream &operator<<(std::ostream &os, const V &v) { return os << "(" << v.x << ", " << v.y << ")"; }',
  ].join("\n");
  return cppProg([
    `V a{${v.ax}, ${v.ay}}, b{${v.bx}, ${v.by}};`,
    `V d{${v.ax}, ${v.ay}};`,
    "V c = a + b;",
    'std::cout << std::boolalpha << c << " [" << c << "] " << (a == d) << " " << (&a == &d) << " " << (a < b) << std::endl;',
  ], extra);
}

export const template: Template = {
  id: "tpl-vec-ops",
  version: "1",
  nodeIds: ["oop.poly.operator-overloading"],
  type: "output",
  subconcepts: ["cpp-operator-overload", "python-dunder-methods", "java-no-operator-overload", "str-repr"],
  languages: LANGS3,
  seeds: 150, // the order-disagreement filter keeps about a third of the seeds
  generate(seed) {
    const r = prng(seed + 4513);
    const difficulty = difficultyOf(seed);
    const ax = r.int(1, 9), ay = r.int(1, 9), bx = r.int(1, 9), by = r.int(1, 9);
    const lenLess = ax * ax + ay * ay < bx * bx + by * by;
    const lexLess = ax < bx || (ax === bx && ay < by);
    if (lenLess === lexLess) return null; // the two orders must disagree
    const v: P = { ax, ay, bx, by };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, v);
      lineTags[l] = tagLines(code[l]!, [["operator+", "cpp-operator-overload"], ["__add__", "python-dunder-methods"], ["plus(V o)", "java-no-operator-overload"], ["__repr__", "str-repr"]]);
    }
    const B = (l: Lang, x: boolean) => (l === "python" ? (x ? "True" : "False") : x ? "true" : "false");
    const c = `(${ax + bx}, ${ay + by})`;
    const listed = (l: Lang, repr: boolean) => (l === "python" && repr ? `[V(${ax + bx}, ${ay + by})]` : `[${c}]`);
    const line = (l: Lang, o: { repr?: boolean; eq?: boolean; same?: boolean; lt?: boolean }) =>
      `${c} ${listed(l, o.repr ?? true)} ${B(l, o.eq ?? true)} ${B(l, o.same ?? false)} ${B(l, o.lt ?? lenLess)}`;
    const per = (f: (l: Lang) => string | null) => Object.fromEntries(LANGS3.flatMap((l) => { const t = f(l); return t === null ? [] : [[l, literal(l, t)]]; }));
    return {
      params: v,
      stem: `V(x, y) defines addition component-wise, equality of components, "less than" by squared length x² + y², and a text form "(x, y)" (Python's __repr__ is "V(x, y)"; Java uses plus/equals/less/toString because it has no operator overloading). With a = V(${ax}, ${ay}), b = V(${bx}, ${by}), d = a fresh V(${ax}, ${ay}) and c = a + b, the program prints c, c inside a list, a == d (equals in Java), whether a and d are the same object, and a < b. What is printed?`,
      difficulty,
      watchedVars: ["a", "b", "c", "d"],
      code,
      lineTags,
      mutations: [
        { tag: "eq-identity-default", whyWrong: "This output has the equality test compare identity. The class defines == (__eq__, equals) to compare components, so an equal fresh object compares equal.", code: per((l) => line(l, { eq: false })) },
        { tag: "java-eq-compares-content", whyWrong: "This output reports a and d as the same object. They are two separate objects with equal contents; the identity test (is, ==, &a == &d) is false.", code: per((l) => line(l, { same: true })) },
        { tag: "operator-not-called", whyWrong: "This output compares a and b x-first, as if < had a built-in meaning. The class's own operator decides: it compares squared lengths.", code: per((l) => line(l, { lt: lexLess })) },
        { tag: "str-repr-confused", whyWrong: "Python: this output uses __str__ inside the list. print() of an object uses __str__, but a list shows its items with __repr__.", code: per((l) => (l === "python" ? line(l, { repr: false }) : null)) },
      ],
      explain: (answer) => `c = ${c}. The class's equality compares components (true for d) while identity is false. < uses squared lengths: ${ax * ax + ay * ay} vs ${bx * bx + by * by}. Python shows list items with __repr__. Output: ${answer}`,
    };
  },
};
