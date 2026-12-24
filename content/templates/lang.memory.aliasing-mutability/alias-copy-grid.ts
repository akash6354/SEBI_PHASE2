/**
 * Trace questions on aliasing in Python: b = a aliases a list, c = a[:] copies it, grid rows built by a
 * comprehension are independent, [[0] * C] * R repeats ONE row, and an int rebinding never affects another
 * name. Wrong options are executed mutations: assignment taken as a copy, the repeated row taken as independent
 * rows, and the int change seen through the other name.
 */
import { programTemplate } from "@/lib/templates/kit";

type P = { a: number[]; X: number; Y: number; R: number; C: number; Z: number; V: number };

function program(_lang: string, p: P, mut: string | null): string {
  return [
    `a = [${p.a.join(", ")}]`,
    mut === "copyAssign" ? "b = a[:]" : "b = a",
    "c = a[:]",
    `grid = [[0] * ${p.C} for _ in range(${p.R})]`,
    mut === "multRows" ? `trap = [[0] * ${p.C} for _ in range(${p.R})]` : `trap = [[0] * ${p.C}] * ${p.R}`,
    `b.append(${p.X})`,
    `c.append(${p.Y})`,
    `grid[0][0] = ${p.Z}`,
    `trap[0][0] = ${p.Z}`,
    `n = ${p.V}`,
    "m = n",
    "m += 1",
    ...(mut === "intShared" ? ["n = m"] : []),
    "print(a, c, sum(row[0] for row in grid), sum(row[0] for row in trap), n)",
  ].join("\n");
}

export const template = programTemplate<P>({
  id: "tpl-alias-copy-grid",
  nodeIds: ["lang.memory.aliasing-mutability"],
  type: "trace",
  subconcepts: ["alias-same-object", "list-copy-vs-alias", "list-multiplication-trap", "immutable-rebinding"],
  languages: ["python"],
  salt: 8719,
  build(r) {
    const a = Array.from({ length: r.int(2, 4) }, () => r.int(1, 9));
    return { a, X: r.int(10, 19), Y: r.int(20, 29), R: r.int(2, 4), C: r.int(2, 3), Z: r.int(2, 9), V: r.int(1, 9) };
  },
  program,
  stem: (p) => `a = [${p.a.join(", ")}]; b = a; c = a[:]; grid = [[0] * ${p.C} for _ in range(${p.R})]; trap = [[0] * ${p.C}] * ${p.R}. Then b.append(${p.X}), c.append(${p.Y}), grid[0][0] = trap[0][0] = ${p.Z}, and n = ${p.V}; m = n; m += 1. The program prints a, c, the sum of column 0 in grid and in trap, and n. What is printed?`,
  watchedVars: ["a", "b", "c", "n", "m"],
  lineTags: [["b = a", "alias-same-object"], ["c = a[:]", "list-copy-vs-alias"], ["trap = ", "list-multiplication-trap"], ["m += 1", "immutable-rebinding"]],
  mutations: (p) => [
    { mut: "copyAssign", tag: "aliasing-vs-copy", whyWrong: `This output treats b = a as a copy. Both names refer to one list, so b.append(${p.X}) shows up in a.` },
    { mut: "multRows", tag: "list-mult-trap", whyWrong: `This output treats [[0] * ${p.C}] * ${p.R} as ${p.R} separate rows. It repeats one row object, so trap[0][0] = ${p.Z} changes every row.` },
    { mut: "intShared", tag: "immutable-rebinding-missed", whyWrong: "This output changes n along with m. m += 1 makes m refer to a new int; n still refers to the old one." },
  ],
  explain: (p, answer) => `b is a, so a gains ${p.X}; c is a separate copy. trap's rows are one shared list, so column 0 sums to ${p.R}·${p.Z}. Ints are immutable: m += 1 rebinds m only. Output: ${answer}`,
});
