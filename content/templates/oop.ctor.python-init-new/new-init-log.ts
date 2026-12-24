/**
 * Trace questions on Python object creation: Base logs in __new__ and __init__; Child calls super().__init__
 * after logging; Plain defines __init__ without calling super(). The program prints the log, Child's x and
 * whether Plain got an x. Wrong options are executed mutations: the parent __init__ run automatically for Plain,
 * the base __init__ run before the child's own code, and __new__ logged only once.
 */
import { programTemplate } from "@/lib/templates/kit";

type P = { A: number; B: number; K: number; c1: string; c2: string };

function program(_lang: string, p: P, mut: string | null): string {
  const childBody = mut === "baseFirst"
    ? [`        super().__init__(x * ${p.K})`, `        log.append("${p.c1}")`]
    : [`        log.append("${p.c1}")`, `        super().__init__(x * ${p.K})`];
  return [
    "log = []",
    "",
    "",
    "class Base:",
    "    def __new__(cls, *args):",
    ...(mut === "newOnce" ? ["        if not log:", '            log.append("new " + cls.__name__)'] : ['        log.append("new " + cls.__name__)']),
    "        return super().__new__(cls)",
    "",
    "    def __init__(self, x):",
    '        log.append("Base " + str(x))',
    "        self.x = x",
    "",
    "",
    `class ${p.c1}(Base):`,
    "    def __init__(self, x):",
    ...childBody,
    "",
    "",
    `class ${p.c2}(Base):`,
    "    def __init__(self, x):",
    ...(mut === "autoInit" ? ["        Base.__init__(self, x)"] : []),
    `        log.append("${p.c2}")`,
    "",
    "",
    `c = ${p.c1}(${p.A})`,
    `p = ${p.c2}(${p.B})`,
    'print(", ".join(log), "|", c.x, hasattr(p, "x"))',
  ].join("\n");
}

export const template = programTemplate<P>({
  id: "tpl-new-init-log",
  nodeIds: ["oop.ctor.python-init-new"],
  type: "trace",
  subconcepts: ["init-vs-new", "super-init-not-automatic"],
  languages: ["python"],
  salt: 4703,
  build(r) {
    const names = r.shuffle(["Child", "Saver", "Gold", "Card", "Plain", "Basic"]);
    return { A: r.int(2, 9), B: r.int(2, 9), K: r.int(2, 5), c1: names[0], c2: names[1] };
  },
  program,
  stem: (p) => `Base logs in __new__ and __init__. ${p.c1}.__init__ logs its name, then calls super().__init__(x * ${p.K}); ${p.c2}.__init__ only logs its name. The program creates ${p.c1}(${p.A}) and ${p.c2}(${p.B}), then prints the log, c.x, and whether the ${p.c2} object has an x. What is printed?`,
  watchedVars: ["log"],
  lineTags: [["def __new__", "init-vs-new"], ["super().__init__", "super-init-not-automatic"]],
  mutations: (p) => [
    { mut: "autoInit", tag: "python-super-init-auto", whyWrong: `This output runs Base.__init__ for ${p.c2} as well. Python calls only the most derived __init__; the parent's runs only if super().__init__() is called.` },
    { mut: "baseFirst", tag: "init-chain-order", whyWrong: `This output runs Base.__init__ before ${p.c1}'s own log line. The base runs exactly where super().__init__() is called — here after the log.` },
    { mut: "newOnce", tag: "new-runs-once-per-class", whyWrong: "This output logs __new__ only for the first object. __new__ runs once for every object created, before its __init__." },
  ],
  explain: (p, answer) => `For each object, __new__ runs first and then the class's own __init__. ${p.c1} reaches Base.__init__ through super(); ${p.c2} never does, so it has no x. Output: ${answer}`,
});
