/**
 * Output questions (Python) on __new__, __init__ and super().__init__(). Base.__new__ logs "N" and creates the
 * object; Base.__init__ logs "B"; Child.__init__ logs "C" and, depending on the instance, does or does not call
 * super().__init__() (before or after its own log). Each object is built once, so __new__ runs once and then
 * __init__ once. The answer comes from execution; wrong options print what each misreading predicts.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { MEDIUM_SEEDS, difficultyOf, literal } from "@/lib/templates/kit";

type Mode = "none" | "before" | "after";
type P = { mode: Mode; objs: number; v: number; b: number };

function program(p: P): string {
  const child = p.mode === "none"
    ? ['        log.append("C")', `        self.v = ${p.v}`]
    : p.mode === "before"
      ? ["        super().__init__()", '        log.append("C")']
      : ['        log.append("C")', "        super().__init__()"];
  return [
    "log = []",
    "",
    "class Base:",
    "    def __new__(cls):",
    '        log.append("N")',
    "        return super().__new__(cls)",
    "    def __init__(self):",
    '        log.append("B")',
    `        self.v = ${p.b}`,
    "",
    "class Child(Base):",
    "    def __init__(self):",
    ...child,
    "",
    `objs = [Child() for _ in range(${p.objs})]`,
    'print("".join(log), objs[0].v)',
  ].join("\n");
}

export const template: Template = {
  id: "tpl-new-init-chain",
  version: "1",
  nodeIds: ["oop.ctor.python-init-new"],
  type: "output",
  subconcepts: ["init-vs-new", "super-init-not-automatic"],
  languages: ["python"],
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 1597);
    const difficulty = difficultyOf(seed);
    const mode: Mode = r.pick(["none", "before", "after"]);
    const p: P = { mode, objs: difficulty === "easy" ? 2 : r.int(2, 3), v: r.int(50, 99), b: r.int(1, 49) };
    const code = { python: program(p) };
    const lineTags = { python: tagLines(code.python, [["def __new__", "init-vs-new"], ["super().__init__()", "super-init-not-automatic"], ['log.append("C")', "super-init-not-automatic"]]) };
    const per = { none: "NC", before: "NBC", after: "NCB" }[mode];
    const vTruth = mode === "none" ? p.v : p.b;
    const rep = (s: string) => s.repeat(p.objs);
    const lit = (t: string) => ({ python: literal("python", t) });
    return {
      params: p,
      stem: `Base.__new__ appends "N" to a log; Base.__init__ appends "B" and sets self.v = ${p.b}. Child.__init__ ${mode === "none" ? `appends "C" and sets self.v = ${p.v}, without calling super().__init__()` : mode === "before" ? 'calls super().__init__() and then appends "C"' : 'appends "C" and then calls super().__init__()'}. ${p.objs} Child object(s) are created. What does print("".join(log), objs[0].v) show?`,
      difficulty,
      watchedVars: ["log"],
      code,
      lineTags,
      mutations: [
        mode === "none"
          ? { tag: "python-super-init-auto", whyWrong: "This output runs Base.__init__ automatically. When Child defines __init__, Python calls only that; the base version runs only through super().__init__().", code: lit(`${rep("NBC")} ${p.v}`) }
          : { tag: "python-super-init-auto", whyWrong: "This output runs Base.__init__ twice, once automatically and once through super(). Python calls only Child.__init__; the base runs just once, where super().__init__() is called.", code: lit(`${rep(mode === "before" ? "NBBC" : "NBCB")} ${vTruth}`) },
        { tag: "new-init-order", whyWrong: "This output runs __init__ before __new__. __new__ creates the object first; __init__ then initialises it.", code: lit(`${rep(per.slice(1) + "N")} ${vTruth}`) },
        ...(mode === "none" ? [] : [{ tag: "init-chain-order", whyWrong: "This output puts the base's log on the wrong side of the child's. The order follows where super().__init__() is called inside Child.__init__.", code: lit(`${rep(mode === "before" ? "NCB" : "NBC")} ${vTruth}`) }]),
        { tag: "new-runs-once-per-class", whyWrong: "This output runs __new__ only for the first object. __new__ runs on every instantiation, just before that object's __init__.", code: lit(`N${rep(per.slice(1))} ${vTruth}`) },
      ],
      explain: (answer) => `For each Child(): __new__ logs N, then only Child.__init__ is called; Base.__init__ runs ${mode === "none" ? "never (no super().__init__() call)" : mode === "before" ? "before C, through super()" : "after C, through super()"}. Output: ${answer}`,
    };
  },
};
