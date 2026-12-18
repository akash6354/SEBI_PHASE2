/**
 * Output questions on the C++ diamond: B and C both derive from A (each initialising it with its own value),
 * D derives from both. Without virtual inheritance D holds two A subobjects (A's constructor runs twice,
 * B::v and C::v differ). With virtual inheritance there is one shared A, initialised by the MOST-DERIVED class
 * (D's initializer, or A's default if D names none) — B's and C's initializers for A are ignored. Base classes
 * are constructed in declaration order. The correct answer comes from execution; each wrong option is a small
 * program printing what a learner with that misreading predicts for this exact hierarchy.
 */
import { prng, tagLines, CPP_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type P = { virt: boolean; order: ("B" | "C")[]; dInit: number | null };
const VAL = { B: 1, C: 2 } as const;

function program(p: P): string {
  const v = p.virt ? "virtual " : "";
  return [
    "#include <iostream>",
    "const char *sep = \"\";",
    "void say(const char *s, int x = -1) { std::cout << sep << s; if (x >= 0) std::cout << x; sep = \" \"; }",
    "struct A { int v; A(int x = 0) : v(x) { say(\"A\", x); } };",
    `struct B : ${v}A { B() : A(1) { say("B"); } };`,
    `struct C : ${v}A { C() : A(2) { say("C"); } };`,
    `struct D : ${p.order.join(", ")} { D()${p.dInit !== null ? ` : A(${p.dInit})` : ""} { say("D"); } };`,
    "int main() {",
    "    D d;",
    "    std::cout << \"\\n\" << d.B::v << \" \" << d.C::v << std::endl;",
    "    return 0;",
    "}",
  ].join("\n");
}

type Model = { shared: boolean; aVal: (first: "B" | "C") => number; reverse: boolean; derivedFirst: boolean; lastWins: boolean };

function model(p: P, m: Model): string {
  const order = m.reverse ? [...p.order].reverse() : p.order;
  const t: string[] = [];
  let bv = 1, cv = 2;
  if (m.shared) {
    const a = m.aVal(order[0]);
    t.push(`A${a}`, ...order);
    bv = cv = a;
  } else {
    for (const x of order) t.push(`A${VAL[x]}`, x);
    if (m.lastWins) bv = cv = VAL[order[order.length - 1]];
  }
  t.push("D");
  const trace = m.derivedFirst ? [...t].reverse() : t;
  return `${trace.join(" ")}\n${bv} ${cv}`;
}

const literal = (text: string) => CPP_MAIN(text.split("\n").map((l) => `    std::cout << "${l}" << std::endl;`).join("\n"));

export const template: Template = {
  id: "tpl-cpp-diamond-init",
  version: "1",
  nodeIds: ["oop.inherit.diamond"],
  type: "output",
  subconcepts: ["diamond-problem", "virtual-base-class", "diamond-ctor-count"],
  languages: ["cpp"] as Lang[],
  seeds: 60,
  generate(seed) {
    const r = prng(seed + 2580);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const virt = difficulty === "easy" ? false : difficulty === "medium" ? r.chance(0.5) : true;
    const order: ("B" | "C")[] = r.chance(0.5) ? ["B", "C"] : ["C", "B"];
    const dInit = virt && (difficulty === "exam_plus" || r.chance(0.5)) ? r.int(3, 9) : null;
    const p: P = { virt, order, dInit };
    const code = { cpp: program(p) };
    const truthA = dInit ?? 0;
    const base: Model = { shared: virt, aVal: () => truthA, reverse: false, derivedFirst: false, lastWins: false };
    const lit = (m: Partial<Model>) => {
      const t = model(p, { ...base, ...m });
      return { cpp: t === model(p, base) ? code.cpp : literal(t) };
    };
    const mutations = virt
      ? [
        { tag: "virtual-base-ignored", whyWrong: "This output gives D two A subobjects. With virtual inheritance B and C share one A, constructed once.", code: lit({ shared: false }) },
        { tag: "virtual-base-init-by-middle", whyWrong: `This output lets ${order[0]}'s initializer A(${VAL[order[0]]}) build the shared A. A virtual base is initialised by the most-derived class (D): ${dInit !== null ? `A(${dInit})` : "A's default constructor, since D names no initializer"}.`, code: lit({ aVal: (f) => VAL[f] }) },
        { tag: "base-ctor-order-reversed", whyWrong: `This output constructs D's bases in the opposite order. Bases are constructed in the order they are listed in the class head (${order.join(", ")}).`, code: lit({ reverse: true }) },
        { tag: "ctor-order-derived-first", whyWrong: "This output runs constructors from the most-derived class down. The shared virtual base comes first, then the direct bases, then D's body.", code: lit({ derivedFirst: true }) },
      ]
      : [
        { tag: "diamond-single-copy-assumed", whyWrong: "This output gives D a single A. Without virtual inheritance B and C each contain their own A, so A's constructor runs twice and B::v, C::v are separate.", code: lit({ shared: true, aVal: (f) => VAL[f] }) },
        { tag: "diamond-single-copy-assumed", whyWrong: "This output assumes both paths write one shared v. B::v and C::v are two different subobjects' members (1 and 2).", code: lit({ lastWins: true }) },
        { tag: "base-ctor-order-reversed", whyWrong: `This output constructs D's bases in the opposite order. Bases are constructed in the order they are listed in the class head (${order.join(", ")}).`, code: lit({ reverse: true }) },
        { tag: "ctor-order-derived-first", whyWrong: "This output runs constructors from the most-derived class down. Each base (with its own A first) is built before D's body.", code: lit({ derivedFirst: true }) },
      ];
    return {
      params: p,
      stem: `B and C ${virt ? "virtually " : ""}inherit from A, initialising it with A(1) and A(2); D : ${order.join(", ")}${dInit !== null ? ` initialises A(${dInit})` : ""}. A's constructor prints A and its argument. The program builds a D, then prints d.B::v and d.C::v. What is printed?`,
      difficulty,
      watchedVars: [],
      code,
      lineTags: { cpp: tagLines(code.cpp, [["virtual A", "virtual-base-class"], ["struct D", "diamond-problem"], ["A(1)", "diamond-ctor-count"], ["A(2)", "diamond-ctor-count"]]) },
      mutations,
      explain: (answer) => virt
        ? `Virtual inheritance: one shared A, built first by the most-derived class (${dInit !== null ? `A(${dInit})` : "default A(0)"}); B's and C's A(…) initializers are ignored. Then the bases in declaration order, then D. Output:\n${answer}`
        : `Non-virtual diamond: each of ${order.join(" and ")} builds its own A (with its own value) before its body, in declaration order, then D. Output:\n${answer}`,
    };
  },
};
