/**
 * Trace questions on Python's copy module: s = copy.copy(a) shares the items list, d = copy.deepcopy(a) does
 * not; then s.items.append, s.label = ..., d.items.append. The program prints a.label, a.items, whether s.items is
 * a.items, and d.items. Wrong options are executed mutations: the shallow copy treated as deep, the shallow copy
 * treated as the same object, and the deep copy treated as shallow.
 */
import { programTemplate } from "@/lib/templates/kit";

type P = { items: string[]; y: string; z: string; la: string; ls: string };

function program(_lang: string, p: P, mut: string | null): string {
  const s = mut === "shallowDeep" ? "copy.deepcopy(a)" : mut === "alias" ? "a" : "copy.copy(a)";
  const d = mut === "deepShallow" ? "copy.copy(a)" : "copy.deepcopy(a)";
  return [
    "import copy",
    "",
    "",
    "class Box:",
    "    def __init__(self, label, items):",
    "        self.label = label",
    "        self.items = items",
    "",
    "",
    `a = Box("${p.la}", [${p.items.map((x) => `"${x}"`).join(", ")}])`,
    `s = ${s}`,
    `d = ${d}`,
    `s.items.append("${p.y}")`,
    `s.label = "${p.ls}"`,
    `d.items.append("${p.z}")`,
    "print(a.label, a.items, s.items is a.items, d.items)",
  ].join("\n");
}

export const template = programTemplate<P>({
  id: "tpl-copy-module",
  nodeIds: ["oop.traps.copy-semantics"],
  type: "trace",
  subconcepts: ["shallow-copy-object", "deep-copy-object", "python-copy-module"],
  languages: ["python"],
  salt: 5099,
  build(r) {
    const pool = r.shuffle(["pen", "ink", "cap", "map", "key", "cup", "box"]);
    const n = r.int(1, 3);
    return { items: pool.slice(0, n), y: pool[n], z: pool[n + 1], la: r.pick(["A", "L", "M"]), ls: r.pick(["S", "T"]) };
  },
  program,
  stem: (p) => `a = Box("${p.la}", [${p.items.map((x) => `"${x}"`).join(", ")}]); s = copy.copy(a); d = copy.deepcopy(a); then s.items.append("${p.y}"), s.label = "${p.ls}", d.items.append("${p.z}"). The program prints a.label, a.items, s.items is a.items, and d.items. What is printed?`,
  watchedVars: ["a", "s", "d"],
  lineTags: [["copy.copy(a)", "shallow-copy-object"], ["copy.deepcopy(a)", "deep-copy-object"]],
  mutations: (p) => [
    { mut: "shallowDeep", tag: "shallow-is-deep", whyWrong: `This output gives the shallow copy its own list. copy.copy copies only the Box; s.items is the same list as a.items, so "${p.y}" appears in a.` },
    { mut: "alias", tag: "shallow-copy-is-alias", whyWrong: `This output treats s as a itself. s is a new Box, so s.label = "${p.ls}" changes only s.` },
    { mut: "deepShallow", tag: "shallow-vs-deep-copy", whyWrong: "This output lets the deep copy share the list. deepcopy copies nested objects too, so d.items is independent of a.items." },
  ],
  explain: (p, answer) => `copy.copy makes a new Box whose attributes refer to the same objects (one shared list); deepcopy copies the list as well. Rebinding s.label affects s only. Output: ${answer}`,
});
