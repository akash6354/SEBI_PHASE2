/**
 * Output questions (Python) on underscore conventions, name mangling and properties. A sets self._p and
 * self.__q (stored as _A__q); B(A) sets its own self.__q (stored as _B__q), so the two never collide. A
 * property `area` recomputes on every access and counts the calls. The program prints b._p, b._A__q,
 * b._B__q, whether b has an attribute literally named "__q", and the number of property calls.
 * The answer comes from execution; wrong options print what each misreading predicts.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { MEDIUM_SEEDS, difficultyOf, literal } from "@/lib/templates/kit";

type P = { p: number; qa: number; qb: number; w: number; reads: number };

function program(v: P): string {
  return [
    "class A:",
    "    def __init__(self):",
    `        self._p = ${v.p}`,
    `        self.__q = ${v.qa}`,
    "        self.calls = 0",
    "    @property",
    "    def area(self):",
    "        self.calls += 1",
    `        return self._p * ${v.w}`,
    "",
    "class B(A):",
    "    def __init__(self):",
    "        super().__init__()",
    `        self.__q = ${v.qb}`,
    "",
    "b = B()",
    `total = ${Array.from({ length: v.reads }, () => "b.area").join(" + ")}`,
    'print(b._p, b._A__q, b._B__q, hasattr(b, "__q"), total, b.calls)',
  ].join("\n");
}

export const template: Template = {
  id: "tpl-mangling-property",
  version: "1",
  nodeIds: ["oop.encap.python-conventions"],
  type: "output",
  subconcepts: ["single-underscore", "name-mangling", "property-decorator"],
  languages: ["python"],
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 5527);
    const difficulty = difficultyOf(seed);
    const v: P = { p: r.int(2, 9), qa: r.int(10, 49), qb: r.int(50, 99), w: r.int(2, 6), reads: { easy: 2, medium: 2, hard: 3, exam_plus: 3 }[difficulty] };
    const code = { python: program(v) };
    const lineTags = { python: tagLines(code.python, [["self._p", "single-underscore"], ["self.__q", "name-mangling"], ["@property", "property-decorator"]]) };
    const area = v.p * v.w;
    const line = (qa: number, qb: number, has: boolean, calls: number) => `${v.p} ${qa} ${qb} ${has ? "True" : "False"} ${area * v.reads} ${calls}`;
    const lit = (t: string) => ({ python: literal("python", t) });
    return {
      params: v,
      stem: `class A sets self._p = ${v.p} and self.__q = ${v.qa}; class B(A) calls super().__init__() and then sets self.__q = ${v.qb}. A's property area increments self.calls and returns _p * ${v.w}. With b = B() and total = ${Array.from({ length: v.reads }, () => "b.area").join(" + ")}, what does print(b._p, b._A__q, b._B__q, hasattr(b, "__q"), total, b.calls) show?`,
      difficulty,
      watchedVars: ["b._p", "b._A__q", "b._B__q", "b.calls"],
      code,
      lineTags,
      mutations: [
        { tag: "name-mangling-misread", whyWrong: `This output lets B's self.__q overwrite A's. Each class body mangles __q with its own name, so A's value lives in _A__q (${v.qa}) and B's in _B__q (${v.qb}).`, code: lit(line(v.qb, v.qb, false, v.reads)) },
        { tag: "name-mangling-kept", whyWrong: "This output says b has an attribute literally named __q. Inside a class body __q is renamed to _ClassName__q; no attribute called __q exists.", code: lit(line(v.qa, v.qb, true, v.reads)) },
        { tag: "property-cached-assumed", whyWrong: `This output counts one call. A property runs its getter on every access, so ${v.reads} reads mean ${v.reads} calls.`, code: lit(line(v.qa, v.qb, false, 1)) },
      ],
      explain: (answer) => `_p is an ordinary attribute (the underscore is only a convention). __q is mangled per class: _A__q = ${v.qa} and _B__q = ${v.qb}. The property's getter runs on each of the ${v.reads} reads. Output: ${answer}`,
    };
  },
};
