/**
 * Output questions on Python's C3 method resolution order and cooperative super(). Random multiple-inheritance
 * hierarchies are built (diamonds and two-level variants); each f() records its class name and, usually, calls
 * super().f(). The program prints the MRO (without object) and the call chain of X().f().
 * The correct answer comes from running Python; each wrong option is a small program printing what a learner
 * with that misreading predicts for this exact hierarchy (depth-first MRO, breadth-first MRO, super() taken as
 * "my first parent", chain assumed to continue past a class that does not call super()).
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Cls = { name: string; bases: string[]; sup: boolean };

function c3(classes: Cls[], name: string, memo = new Map<string, string[] | null>()): string[] | null {
  if (memo.has(name)) return memo.get(name)!;
  const c = classes.find((k) => k.name === name)!;
  const seqs: string[][] = [];
  for (const b of c.bases) { const m = c3(classes, b, memo); if (!m) { memo.set(name, null); return null; } seqs.push([...m]); }
  seqs.push([...c.bases]);
  const out = [name];
  for (;;) {
    const live = seqs.filter((s) => s.length > 0);
    if (live.length === 0) break;
    const head = live.map((s) => s[0]).find((h) => !live.some((s) => s.slice(1).includes(h)));
    if (!head) { memo.set(name, null); return null; }
    out.push(head);
    for (const s of live) if (s[0] === head) s.shift();
  }
  memo.set(name, out);
  return out;
}

function dfs(classes: Cls[], name: string): string[] {
  const out: string[] = [];
  const go = (n: string) => { if (!out.includes(n)) out.push(n); for (const b of classes.find((k) => k.name === n)!.bases) go(b); };
  go(name);
  return out;
}

function bfs(classes: Cls[], name: string): string[] {
  const out: string[] = [];
  const q = [name];
  while (q.length) { const n = q.shift()!; if (out.includes(n)) continue; out.push(n); q.push(...classes.find((k) => k.name === n)!.bases); }
  return out;
}

function chain(classes: Cls[], order: string[], mode: "mro" | "parent" | "unbroken", start: string): string[] {
  const get = (n: string) => classes.find((k) => k.name === n)!;
  const t: string[] = [];
  if (mode === "parent") {
    let cur: string | undefined = start;
    while (cur) { t.push(cur); const c = get(cur); cur = c.sup && c.bases.length ? c.bases[0] : undefined; }
    return t;
  }
  for (const n of order) { t.push(n); if (mode === "mro" && !get(n).sup) break; if (get(n).bases.length === 0) break; }
  return t;
}

function program(classes: Cls[], X: string): string {
  const lines: string[] = ["out = []"];
  for (const c of classes) {
    lines.push(`class ${c.name}${c.bases.length ? `(${c.bases.join(", ")})` : ""}:`, "    def f(self):", `        out.append("${c.name}")`);
    if (c.sup) lines.push("        super().f()");
  }
  lines.push(`print(*[k.__name__ for k in ${X}.__mro__ if k is not object])`, `${X}().f()`, "print(*out)");
  return lines.join("\n");
}

const literal = (l1: string[], l2: string[]) => `print("${l1.join(" ")}")\nprint("${l2.join(" ")}")`;

export const template: Template = {
  id: "tpl-c3-super-chain",
  version: "1",
  nodeIds: ["oop.inherit.mro-super"],
  type: "output",
  subconcepts: ["c3-mro", "super-follows-mro", "cooperative-super"],
  languages: ["python"] as Lang[],
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 3737);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const sw = <T,>(xs: T[]) => (r.chance(0.5) ? xs : [...xs].reverse());
    let classes: Cls[];
    let X: string;
    if (difficulty === "easy") {
      classes = [{ name: "A", bases: [], sup: false }, { name: "B", bases: ["A"], sup: true }, { name: "C", bases: ["A"], sup: true }, { name: "D", bases: sw(["B", "C"]), sup: true }];
      X = "D";
    } else if (difficulty === "medium") {
      classes = [{ name: "A", bases: [], sup: false }, { name: "B", bases: ["A"], sup: true }, { name: "C", bases: ["A"], sup: true }, { name: "D", bases: ["A"], sup: true }, { name: "E", bases: r.shuffle(["B", "C", "D"]).slice(0, r.int(2, 3)), sup: true }];
      X = "E";
    } else if (difficulty === "hard") {
      classes = [{ name: "A", bases: [], sup: false }, { name: "B", bases: ["A"], sup: true }, { name: "C", bases: ["A"], sup: true }, { name: "D", bases: ["B"], sup: true }, { name: "E", bases: ["C"], sup: true }, { name: "F", bases: sw(["D", "E"]), sup: true }];
      X = "F";
    } else {
      classes = [{ name: "A", bases: [], sup: false }, { name: "B", bases: ["A"], sup: true }, { name: "C", bases: ["A"], sup: true }, { name: "D", bases: sw(["B", "C"]), sup: true }, { name: "E", bases: [r.chance(0.5) ? "C" : "B"], sup: true }, { name: "F", bases: sw(["D", "E"]), sup: true }];
      X = "F";
    }
    // harder levels: one class (not the root, not X) may break the chain
    if ((difficulty === "hard" || difficulty === "exam_plus") && r.chance(0.5)) {
      const mid = classes.filter((c) => c.bases.length > 0 && c.name !== X);
      mid[r.int(0, mid.length - 1)].sup = false;
    }
    const mro = c3(classes, X);
    if (!mro) return null; // inconsistent hierarchy — Python would raise TypeError
    const code = { python: program(classes, X) };
    const truth = [mro.join(" "), chain(classes, mro, "mro", X).join(" ")].join("\n");
    const lit = (l1: string[], l2: string[]) => ({ python: [l1.join(" "), l2.join(" ")].join("\n") === truth ? code.python : literal(l1, l2) });
    const d = dfs(classes, X), b = bfs(classes, X);
    const rev = classes.map((c) => ({ ...c, bases: [...c.bases].reverse() }));
    const rmro = c3(rev, X) ?? mro;
    const explicit = (n: string): string[] => { const c = classes.find((k) => k.name === n)!; return [n, ...(c.sup ? c.bases.flatMap(explicit) : [])]; };
    return {
      params: { classes, X },
      stem: `Each f() records its class name${classes.some((c) => c.bases.length && !c.sup) ? "; a class without a super().f() line stops the chain" : " and calls super().f()"}. The program prints ${X}'s MRO (without object), then the names recorded by ${X}().f(). What is printed?`,
      difficulty,
      watchedVars: [],
      code,
      lineTags: { python: tagLines(code.python, [["super().f()", "super-follows-mro"], ["__mro__", "c3-mro"], ["(", "cooperative-super"]]) },
      mutations: [
        { tag: "mro-depth-first", whyWrong: "This output uses a depth-first, left-to-right search (each class's whole ancestry before the next base). C3 keeps a class after all of its subclasses, so a shared base comes only after every class that inherits from it.", code: lit(d, chain(classes, d, "mro", X)) },
        { tag: "mro-depth-first", whyWrong: "This output searches level by level (breadth-first). C3 is neither depth- nor breadth-first: it merges the bases' MROs, keeping each base's own order and the order bases are listed.", code: lit(b, chain(classes, b, "mro", X)) },
        { tag: "super-is-parent", whyWrong: "This output treats super() as \"my first parent class\". super() means the NEXT class in the MRO of the actual object, which can be a sibling class.", code: lit(mro, chain(classes, mro, "parent", X)) },
        { tag: "super-chain-unbroken", whyWrong: "This output keeps going past a class whose f() does not call super().f(). The chain continues only while each method calls super().", code: lit(mro, chain(classes, mro, "unbroken", X)) },
      ].concat([
        { tag: "mro-right-to-left", whyWrong: "This output searches the listed bases right to left. The MRO keeps the bases in the order they are written in the class statement.", code: lit(rmro, chain(rev, rmro, "mro", X)) },
        { tag: "diamond-base-twice", whyWrong: "This output runs the shared base once for every path to it, as if each f() called every parent directly. super() follows one MRO, so each class's f() runs at most once.", code: lit(mro, explicit(X)) },
      ]),
      explain: (answer) => `C3: ${X} first, then a merge of its bases' MROs that keeps every class before its own bases and keeps the listed base order. super().f() calls the next class in that MRO (of the actual object), and the chain stops at a method that does not call super(). Output:\n${answer}`,
    };
  },
};
