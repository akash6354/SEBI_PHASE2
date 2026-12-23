/**
 * Output questions on fields, this/self and parameter shadowing. Box has a field x; setA(x) assigns to its
 * PARAMETER x (the field is untouched), setB(v) assigns this.x / self.x, bump() increments the field.
 * Two objects a and b are used, then c = a and c.bump(): in Java/Python c is a second reference to a, in C++
 * `Box c = a;` copies a. The answer comes from execution; wrong options print what each misreading predicts.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg, literal } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type P = { p: number; q: number; r: number };

function program(lang: Lang, v: P): string {
  if (lang === "python") {
    return [
      "class Box:",
      "    def __init__(self):",
      "        self.x = 0",
      "    def set_a(self, x):",
      "        x = x * 2",
      "    def set_b(self, v):",
      "        self.x = v",
      "    def bump(self):",
      "        self.x += 1",
      "",
      "a, b = Box(), Box()",
      `a.set_b(${v.p})`,
      `b.set_b(${v.q})`,
      `a.set_a(${v.r})`,
      "b.bump()",
      "c = a",
      "c.bump()",
      "print(a.x, b.x, c.x)",
    ].join("\n");
  }
  if (lang === "java") {
    const extra = [
      "    static class Box {",
      "        int x;",
      "        void setA(int x) { x = x * 2; }",
      "        void setB(int v) { this.x = v; }",
      "        void bump() { x++; }",
      "    }",
    ].join("\n");
    return javaProg(["Box a = new Box(), b = new Box();", `a.setB(${v.p});`, `b.setB(${v.q});`, `a.setA(${v.r});`, "b.bump();", "Box c = a;", "c.bump();", 'System.out.println(a.x + " " + b.x + " " + c.x);'], extra);
  }
  const extra = [
    "struct Box {",
    "    int x = 0;",
    "    void setA(int x) { x = x * 2; }",
    "    void setB(int v) { this->x = v; }",
    "    void bump() { x++; }",
    "};",
  ].join("\n");
  return cppProg(["Box a, b;", `a.setB(${v.p});`, `b.setB(${v.q});`, `a.setA(${v.r});`, "b.bump();", "Box c = a;", "c.bump();", 'std::cout << a.x << " " << b.x << " " << c.x << std::endl;'], extra);
}

export const template: Template = {
  id: "tpl-this-shadow",
  version: "1",
  nodeIds: ["oop.class.members"],
  type: "output",
  subconcepts: ["instance-fields", "this-self", "method-call-binding"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 9431);
    const difficulty = difficultyOf(seed);
    const v: P = { p: r.int(2, 30), q: r.int(31, 60), r: r.int(4, 25) };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, v);
      lineTags[l] = tagLines(code[l]!, [["x = x * 2", "this-self"], ["this.x = v", "this-self"], ["this->x = v", "this-self"], ["self.x = v", "this-self"], ["c = a", "method-call-binding"]]);
    }
    const alias = (l: Lang) => l !== "cpp";
    const out = (a: number, b: number, c: number) => `${a} ${b} ${c}`;
    const per = (f: (l: Lang) => string | null) => Object.fromEntries(LANGS3.flatMap((l) => { const t = f(l); return t === null ? [] : [[l, literal(l, t)]]; }));
    return {
      params: v,
      stem: `Box has a field x (initially 0). setA(x) does x = x * 2, setB(v) assigns the field, bump() adds 1 to it. The program runs a.setB(${v.p}); b.setB(${v.q}); a.setA(${v.r}); b.bump(); then c = a and c.bump(), and prints a.x, b.x, c.x. What is printed?`,
      difficulty,
      watchedVars: ["a.x", "b.x", "c.x"],
      code,
      lineTags,
      mutations: [
        { tag: "local-shadows-field", whyWrong: `This output lets setA change the field. Inside setA the name x is the parameter, so x = x * 2 changes only the parameter; the field keeps ${v.p}.`, code: per((l) => out(v.r * 2 + (alias(l) ? 1 : 0), v.q + 1, v.r * 2 + 1)) },
        { tag: "instance-fields-shared", whyWrong: "This output gives all objects one shared x. Each object has its own copy of an instance field.", code: per(() => out(v.q + 2, v.q + 2, v.q + 2)) },
        { tag: "aliasing-vs-copy", whyWrong: "This output treats c = a as a copy. In Java and Python it copies the reference, so c.bump() changes a too.", code: per((l) => (l === "cpp" ? null : out(v.p, v.q + 1, v.p + 1))) },
        { tag: "cpp-assign-copies-reference", whyWrong: "This output treats Box c = a; as an alias. In C++ it copies the object, so c.bump() leaves a unchanged.", code: per((l) => (l === "cpp" ? out(v.p + 1, v.q + 1, v.p + 1) : null)) },
      ],
      explain: (answer, lang) => `setA only changes its parameter. ${lang === "cpp" ? "Box c = a; copies a, so c.bump() changes only the copy." : "c = a makes c refer to the same object, so c.bump() changes a."} Output: ${answer}`,
    };
  },
};
