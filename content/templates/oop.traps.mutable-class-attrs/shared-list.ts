/**
 * Output questions (Python) on mutable class attributes. Cart.items = [] and Cart.tags = [] live on the class.
 * add() appends through self.items — the ONE class list. a.tags = a.tags + [r] builds a new list and binds it
 * as an instance attribute of a; b.tags += [s] extends the class list IN PLACE and then also binds that same
 * list as b's instance attribute. Fixed carts create self.items = [] in __init__.
 * The answer comes from execution; wrong options print what each misreading predicts.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { MEDIUM_SEEDS, difficultyOf, literal } from "@/lib/templates/kit";

type P = { p: number; q: number; r: number; s: number; f: number };

function program(v: P): string {
  return [
    "class Cart:",
    "    items = []",
    "    tags = []",
    "    def add(self, x):",
    "        self.items.append(x)",
    "",
    "class Fixed:",
    "    def __init__(self):",
    "        self.items = []",
    "",
    "a, b = Cart(), Cart()",
    `a.add(${v.p})`,
    `b.add(${v.q})`,
    `a.tags = a.tags + [${v.r}]`,
    `b.tags += [${v.s}]`,
    "f, g = Fixed(), Fixed()",
    `f.items.append(${v.f})`,
    "print(a.items, b.items, a.tags, b.tags, Cart.tags, g.items)",
  ].join("\n");
}

export const template: Template = {
  id: "tpl-shared-class-list",
  version: "1",
  nodeIds: ["oop.traps.mutable-class-attrs"],
  type: "output",
  subconcepts: ["mutable-class-attr-shared", "append-vs-assign-class-attr", "fix-init-instance-attr"],
  languages: ["python"],
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 6977);
    const difficulty = difficultyOf(seed);
    const v: P = { p: r.int(1, 9), q: r.int(10, 19), r: r.int(20, 29), s: r.int(30, 39), f: r.int(40, 49) };
    const code = { python: program(v) };
    const lineTags = { python: tagLines(code.python, [["items = []", "mutable-class-attr-shared"], ["a.tags = a.tags +", "append-vs-assign-class-attr"], ["b.tags +=", "append-vs-assign-class-attr"], ["self.items = []", "fix-init-instance-attr"]]) };
    const { p, q, s } = v;
    const L = (xs: number[]) => `[${xs.join(", ")}]`;
    const line = (ai: number[], bi: number[], at: number[], bt: number[], ct: number[], gi: number[]) => [ai, bi, at, bt, ct, gi].map(L).join(" ");
    const lit = (t: string) => ({ python: literal("python", t) });
    return {
      params: v,
      stem: `class Cart has class attributes items = [] and tags = [], and add(self, x) does self.items.append(x). class Fixed creates self.items = [] in __init__. After a, b = Cart(), Cart(); a.add(${p}); b.add(${q}); a.tags = a.tags + [${v.r}]; b.tags += [${s}]; f, g = Fixed(), Fixed(); f.items.append(${v.f}), what does print(a.items, b.items, a.tags, b.tags, Cart.tags, g.items) show?`,
      difficulty,
      watchedVars: ["Cart.items", "Cart.tags"],
      code,
      lineTags,
      mutations: [
        { tag: "class-list-per-instance", whyWrong: "This output gives each Cart its own items list. The list in the class body is created once and shared; self.items.append(...) changes that one list.", code: lit(line([p], [q], [v.r], [s], [s], [])) },
        { tag: "assign-plus-mutates-class", whyWrong: `This output lets a.tags = a.tags + [${v.r}] change the class list. + builds a NEW list, and the assignment binds it on a alone.`, code: lit(line([p, q], [p, q], [v.r], [v.r, s], [v.r, s], [])) },
        { tag: "iadd-rebinds-list", whyWrong: `This output treats b.tags += [${s}] like b.tags = b.tags + [${s}]. For a list, += extends the existing (class) list in place, so Cart.tags changes too.`, code: lit(line([p, q], [p, q], [v.r], [s], [], [])) },
        { tag: "instance-fields-shared", whyWrong: "This output lets Fixed objects share their list. Each __init__ call creates a fresh list for that object.", code: lit(line([p, q], [p, q], [v.r], [s], [s], [v.f])) },
      ],
      explain: (answer) => `Cart.items is one shared list, so both carts see [${p}, ${q}]. a.tags + [...] makes a new list stored on a; b.tags += [...] extends Cart.tags in place (and stores it on b). Fixed makes a new list per object. Output: ${answer}`,
    };
  },
};
