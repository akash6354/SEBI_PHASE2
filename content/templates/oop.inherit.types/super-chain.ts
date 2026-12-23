/**
 * Output questions on a multilevel chain of overrides that each extend the parent version: A.tag() returns "A";
 * B.tag() returns super.tag() + "B"; C (extends B) returns super.tag() + "C"; a sibling S (extends A) overrides
 * tag() WITHOUT calling super. The program prints tag() for C, B, S and A objects in a random order.
 * The answer comes from execution; wrong options print what each misreading predicts: the middle class skipped,
 * the base version always running, the chain order reversed, and the sibling sharing B's override.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg, literal } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

const OBJS = ["C", "B", "S", "A"] as const;
type Obj = (typeof OBJS)[number];
type P = { order: Obj[]; s: string };

function program(lang: Lang, p: P): string {
  if (lang === "python") {
    return [
      "class A:",
      '    def tag(self): return "A"',
      "class B(A):",
      '    def tag(self): return super().tag() + "B"',
      "class C(B):",
      '    def tag(self): return super().tag() + "C"',
      "class S(A):",
      `    def tag(self): return "${p.s}"`,
      `print(" ".join(o.tag() for o in [${p.order.map((o) => `${o}()`).join(", ")}]))`,
    ].join("\n");
  }
  if (lang === "java") {
    const extra = [
      '    static class A { String tag() { return "A"; } }',
      '    static class B extends A { String tag() { return super.tag() + "B"; } }',
      '    static class C extends B { String tag() { return super.tag() + "C"; } }',
      `    static class S extends A { String tag() { return "${p.s}"; } }`,
    ].join("\n");
    return javaProg([`A[] objs = { ${p.order.map((o) => `new ${o}()`).join(", ")} };`, "StringBuilder sb = new StringBuilder();", 'for (A o : objs) sb.append(sb.length() > 0 ? " " : "").append(o.tag());', "System.out.println(sb);"], extra);
  }
  const extra = [
    'struct A { virtual std::string tag() const { return "A"; } virtual ~A() = default; };',
    'struct B : A { std::string tag() const override { return A::tag() + "B"; } };',
    'struct C : B { std::string tag() const override { return B::tag() + "C"; } };',
    `struct S : A { std::string tag() const override { return "${p.s}"; } };`,
  ].join("\n");
  return cppProg([...p.order.map((o, i) => `${o} o${i};`), `const A *objs[] = { ${p.order.map((_, i) => `&o${i}`).join(", ")} };`, "std::string out;", 'for (const A *o : objs) out += (out.empty() ? "" : " ") + o->tag();', "std::cout << out << std::endl;"], extra, "#include <iostream>\n#include <string>");
}

export const template: Template = {
  id: "tpl-super-chain",
  version: "1",
  nodeIds: ["oop.inherit.types"],
  type: "output",
  subconcepts: ["multilevel-inheritance", "hierarchical-inheritance", "single-inheritance"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 3613);
    const difficulty = difficultyOf(seed);
    const order = r.shuffle([...OBJS]).slice(0, difficulty === "easy" ? 3 : 4);
    if (!order.includes("C")) order[0] = "C";
    if (!order.includes("S")) order[order.length - 1] = "S";
    const s = r.pick(["S", "sib", "X", "Z"]);
    const p: P = { order, s };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p);
      lineTags[l] = tagLines(code[l]!, [["class C", "multilevel-inheritance"], ["struct C", "multilevel-inheritance"], ["class S", "hierarchical-inheritance"], ["struct S", "hierarchical-inheritance"], ["class B", "single-inheritance"], ["struct B", "single-inheritance"]]);
    }
    const truth: Record<Obj, string> = { A: "A", B: "AB", C: "ABC", S: s };
    const line = (over: Partial<Record<Obj, string>>) => order.map((o) => over[o] ?? truth[o]).join(" ");
    const lit = (t: string) => Object.fromEntries(LANGS3.map((l) => [l, literal(l, t)]));
    return {
      params: p,
      stem: `A.tag() returns "A". B extends A and returns the parent's tag() + "B"; C extends B and returns the parent's tag() + "C". S extends A and returns "${s}" without calling the parent. What is printed for ${order.map((o) => `a ${o}`).join(", ")} (space-separated)?`,
      difficulty,
      watchedVars: ["objs"],
      code,
      lineTags,
      mutations: [
        { tag: "multilevel-middle-skipped", whyWrong: "This output skips B's contribution for a C. C's parent call runs B.tag(), which itself calls A.tag(): every level adds its letter.", code: lit(line({ C: "AC" })) },
        { tag: "inherit-always-base", whyWrong: "This output runs A's version for every object. Each class's own override runs; the parent's part appears only through the explicit super/parent call.", code: lit(line({ B: "A", C: "A", S: "A" })) },
        { tag: "super-chain-order", whyWrong: "This output puts each class's letter BEFORE its parent's. The parent's result comes first in parent() + \"X\", so the chain reads A, B, C.", code: lit(line({ B: "BA", C: "CBA" })) },
        { tag: "sibling-shares-overrides", whyWrong: "This output lets S pick up B's override. S and B are siblings under A; S only has A's members and its own.", code: lit(line({ S: `A${s}` })) },
      ],
      explain: (answer) => `C → B.tag() + "C" → (A.tag() + "B") + "C" = "ABC"; B gives "AB"; S's override ignores the parent and returns "${s}". Output: ${answer}`,
    };
  },
};
