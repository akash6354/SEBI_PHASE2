/**
 * Trace questions on a mutable class-level list: a.items += [x] extends the shared list in place (and binds
 * a.items to it), b.items = b.items + [y] builds a new list on b only, and c.items.append(z) mutates the shared
 * list. The program prints Bag.items, a.items, b.items and whether a.items is Bag.items. Wrong options are
 * executed mutations: += treated like + (rebinding), + treated as mutating the class list, and a list per
 * instance.
 */
import { programTemplate } from "@/lib/templates/kit";

type P = { x: string; y: string; z: string };

function program(_lang: string, p: P, mut: string | null): string {
  return [
    "class Bag:",
    "    items = []",
    ...(mut === "perInstance" ? ["", "    def __init__(self):", "        self.items = []"] : []),
    "",
    "",
    "a, b, c = Bag(), Bag(), Bag()",
    mut === "iaddRebinds" ? `a.items = a.items + ["${p.x}"]` : `a.items += ["${p.x}"]`,
    mut === "plusMutates" ? `b.items.extend(["${p.y}"])` : `b.items = b.items + ["${p.y}"]`,
    `c.items.append("${p.z}")`,
    "print(Bag.items, a.items, b.items, a.items is Bag.items)",
  ].join("\n");
}

export const template = programTemplate<P>({
  id: "tpl-iadd-vs-plus",
  nodeIds: ["oop.traps.mutable-class-attrs"],
  type: "trace",
  subconcepts: ["mutable-class-attr-shared", "append-vs-assign-class-attr"],
  languages: ["python"],
  salt: 2711,
  build(r) {
    const [x, y, z] = r.shuffle(["pen", "cap", "key", "map", "box", "cup"]).slice(0, 3);
    return { x, y, z };
  },
  program,
  stem: (p) => `class Bag has items = [] in its body. With a, b, c = Bag(), Bag(), Bag(), the program runs a.items += ["${p.x}"], then b.items = b.items + ["${p.y}"], then c.items.append("${p.z}"), and prints Bag.items, a.items, b.items and a.items is Bag.items. What is printed?`,
  watchedVars: ["Bag.items"],
  lineTags: [["items = []", "mutable-class-attr-shared"], ["+= [", "append-vs-assign-class-attr"]],
  mutations: () => [
    { mut: "iaddRebinds", tag: "iadd-rebinds-list", whyWrong: "This output treats += like a.items = a.items + [...]. For a list, += extends the existing (class-level) list in place." },
    { mut: "plusMutates", tag: "assign-plus-mutates-class", whyWrong: "This output lets b.items + [...] change the class list. + builds a new list, which is stored on b only." },
    { mut: "perInstance", tag: "class-list-per-instance", whyWrong: "This output gives every Bag its own list. A list written in the class body is created once and shared." },
  ],
  explain: (p, answer) => `a.items += extends the shared list (now ["${p.x}"]) and binds a.items to it; b.items + [...] copies it into a new list on b; append on c changes the shared list again. Output: ${answer}`,
});
