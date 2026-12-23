/**
 * Output questions (Python) on class vs instance attributes. Counter.n is a class attribute. a.n += k creates
 * an INSTANCE attribute on a that hides the class one; Counter.n += m changes the class attribute (seen by b,
 * which has none of its own); a classmethod bump(cls) adds to cls.n — called on a subclass it creates/updates
 * the subclass's own attribute. The answer comes from execution; wrong options print what each misreading
 * predicts.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { MEDIUM_SEEDS, difficultyOf, literal } from "@/lib/templates/kit";

type P = { n: number; k: number; m: number; j: number };

function program(v: P): string {
  return [
    "class Counter:",
    `    n = ${v.n}`,
    "    @classmethod",
    "    def bump(cls, by):",
    "        cls.n += by",
    "",
    "class Sub(Counter):",
    "    pass",
    "",
    "a, b = Counter(), Counter()",
    `a.n += ${v.k}`,
    `Counter.n += ${v.m}`,
    `Sub.bump(${v.j})`,
    "print(a.n, b.n, Counter.n, Sub.n)",
  ].join("\n");
}

export const template: Template = {
  id: "tpl-class-attr-shadow",
  version: "1",
  nodeIds: ["oop.static.class-vs-instance-attrs"],
  type: "output",
  subconcepts: ["class-attribute-shared", "instance-attribute-shadows-class", "class-attr-via-instance-assignment", "classmethod-staticmethod"],
  languages: ["python"],
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 8263);
    const difficulty = difficultyOf(seed);
    const v: P = { n: r.int(0, 9) * (difficulty === "easy" ? 0 : 1) + 1, k: r.int(1, 5), m: r.int(10, 20), j: r.int(100, 300) };
    const code = { python: program(v) };
    const lineTags = { python: tagLines(code.python, [[`n = ${v.n}`, "class-attribute-shared"], [`a.n += ${v.k}`, "class-attr-via-instance-assignment"], ["Counter.n +=", "class-attribute-shared"], ["def bump(cls", "classmethod-staticmethod"]]) };
    const { n, k, m, j } = v;
    const lit = (t: string) => ({ python: literal("python", t) });
    return {
      params: v,
      stem: `class Counter: n = ${n}, with a classmethod bump(cls, by) doing cls.n += by; class Sub(Counter) adds nothing. After a, b = Counter(), Counter(); a.n += ${k}; Counter.n += ${m}; Sub.bump(${j}), what does print(a.n, b.n, Counter.n, Sub.n) show?`,
      difficulty,
      watchedVars: ["a.n", "b.n", "Counter.n", "Sub.n"],
      code,
      lineTags,
      mutations: [
        { tag: "instance-assign-changes-class", whyWrong: `This output treats a.n += ${k} as changing Counter.n. Assigning through an instance creates an instance attribute on a; the class attribute is untouched.`, code: lit(`${n + k + m} ${n + k + m} ${n + k + m} ${n + k + m + j}`) },
        { tag: "static-shadow-by-instance", whyWrong: `This output lets a keep following the class attribute. After a.n += ${k}, a has its own n = ${n + k}, so the later Counter.n += ${m} does not reach it.`, code: lit(`${n + k + m} ${n + m} ${n + m} ${n + m + j}`) },
        { tag: "classmethod-binding", whyWrong: `This output makes Sub.bump change Counter.n. cls is the class the method is called on, Sub, so cls.n += ${j} gives Sub its own n and leaves Counter alone.`, code: lit(`${n + k} ${n + m + j} ${n + m + j} ${n + m + j}`) },
      ],
      explain: (answer) => `a.n += ${k} reads Counter.n and stores ${n + k} on a. Counter.n becomes ${n + m}; b has no n of its own, so it reads that. Sub.bump(${j}) runs with cls = Sub: it reads ${n + m} through inheritance and stores ${n + m + j} on Sub. Output: ${answer}`,
    };
  },
};
