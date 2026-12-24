/**
 * Trace questions on class versus instance attributes in Python: __init__ increments Counter.count; a
 * classmethod make(cls) records cls.__name__ on cls and builds cls(); then a.count = X is assigned on one instance.
 * The program prints Counter.count, a.count, b.count, Sub.count and the tag seen through each class. Wrong
 * options are executed mutations: the instance assignment taken as a class change, cls taken as the defining
 * class, and the increment made on the instance.
 */
import { programTemplate } from "@/lib/templates/kit";

type P = { c0: number; X: number };

function program(_lang: string, p: P, mut: string | null): string {
  return [
    "class Counter:",
    `    count = ${p.c0}`,
    '    tag = "-"',
    "",
    "    def __init__(self):",
    mut === "perInstance" ? "        self.count += 1" : "        Counter.count += 1",
    "",
    "    @classmethod",
    "    def make(cls):",
    mut === "clsFixed" ? "        Counter.tag = Counter.__name__" : "        cls.tag = cls.__name__",
    "        return cls()",
    "",
    "",
    "class Sub(Counter):",
    "    pass",
    "",
    "",
    "a = Counter()",
    "b = Sub.make()",
    mut === "classChange" ? `Counter.count = ${p.X}` : `a.count = ${p.X}`,
    "print(Counter.count, a.count, b.count, Sub.count, Counter.tag, Sub.tag)",
  ].join("\n");
}

export const template = programTemplate<P>({
  id: "tpl-counter-tags",
  nodeIds: ["oop.static.class-vs-instance-attrs"],
  type: "trace",
  subconcepts: ["class-attribute-shared", "class-attr-via-instance-assignment", "classmethod-staticmethod"],
  languages: ["python"],
  salt: 3371,
  build(r) {
    const c0 = r.int(0, 9);
    let X = r.int(10, 99);
    if (X === c0 + 2) X += 1;
    return { c0, X };
  },
  program,
  stem: (p) => `Counter.count starts at ${p.c0} and Counter.__init__ does Counter.count += 1. The classmethod make(cls) sets cls.tag = cls.__name__ and returns cls(). Sub inherits from Counter. After a = Counter(), b = Sub.make() and a.count = ${p.X}, the program prints Counter.count, a.count, b.count, Sub.count, Counter.tag and Sub.tag. What is printed?`,
  watchedVars: ["Counter.count", "a.count"],
  lineTags: [["Counter.count += 1", "class-attribute-shared"], [`a.count = `, "class-attr-via-instance-assignment"], ["@classmethod", "classmethod-staticmethod"]],
  mutations: (p) => [
    { mut: "classChange", tag: "instance-assign-changes-class", whyWrong: `This output lets a.count = ${p.X} change the class. Assigning through an instance creates an instance attribute on a only.` },
    { mut: "clsFixed", tag: "classmethod-binding", whyWrong: "This output binds cls to Counter. Called as Sub.make(), cls is Sub, so the tag is set on Sub and Counter keeps '-'." },
    { mut: "perInstance", tag: "class-list-per-instance", whyWrong: "This output makes each object count for itself. Counter.count += 1 updates the one attribute stored on the class." },
  ],
  explain: (p, answer) => `Both constructions add 1 to Counter.count (${p.c0 + 2}); Sub and b read it through the class. a.count = ${p.X} shadows it on a only. make set tag on cls = Sub. Output: ${answer}`,
});
