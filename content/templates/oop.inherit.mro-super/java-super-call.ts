/**
 * Output questions (Java) on super.m(): it calls the PARENT class's version (one level up), statically chosen,
 * while any plain call m() inside it still dispatches on the object. A.f() returns "A" + g(); B.f() returns "B" +
 * super.f(); C.f() returns "C" + super.f(); C.up() returns super.f(). g() is overridden in C. The program prints
 * new C().f(), new C().up() and new B().f(). The answer comes from execution; wrong options print what each
 * misreading predicts: super reaching the top class, super.f() treated as this.f(), and the g() call inside
 * A.f() bound statically to A.g().
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { MEDIUM_SEEDS, difficultyOf, javaProg, literal } from "@/lib/templates/kit";

type P = { ga: string; gc: string };

function program(p: P): string {
  const extra = [
    `    static class A { String f() { return "A" + g(); } String g() { return "${p.ga}"; } }`,
    '    static class B extends A { String f() { return "B" + super.f(); } }',
    `    static class C extends B { String f() { return "C" + super.f(); } String up() { return super.f(); } String g() { return "${p.gc}"; } }`,
  ].join("\n");
  return javaProg(['System.out.println(new C().f() + " " + new C().up() + " " + new B().f());'], extra);
}

export const template: Template = {
  id: "tpl-java-super-call",
  version: "1",
  nodeIds: ["oop.inherit.mro-super"],
  type: "output",
  subconcepts: ["java-super-call"],
  languages: ["java"],
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 2689);
    const difficulty = difficultyOf(seed);
    const [ga, gc] = r.shuffle(["x", "y", "z", "q", "w", "k"]).slice(0, 2);
    void difficulty;
    const p: P = { ga, gc };
    const code = { java: program(p) };
    const lineTags = { java: tagLines(code.java, [["super.f()", "java-super-call"]]) };
    const truth = { cf: `CBA${gc}`, up: `BA${gc}`, bf: `BA${ga}` };
    const lit = (cf: string, up: string, bf: string) => ({ java: literal("java", `${cf} ${up} ${bf}`) });
    return {
      params: p,
      stem: `Java: A.f() returns "A" + g() and A.g() returns "${ga}"; B extends A with f() returning "B" + super.f(); C extends B with f() returning "C" + super.f(), up() returning super.f(), and g() returning "${gc}". What does printing new C().f(), new C().up() and new B().f() (space-separated) show?`,
      difficulty: difficultyOf(seed),
      watchedVars: [],
      code,
      lineTags,
      mutations: [
        { tag: "java-super-super", whyWrong: "This output lets C's super.f() jump straight to A. super refers to the direct parent, B; B's own super.f() then reaches A.", code: lit(`CA${gc}`, `A${gc}`, truth.bf) },
        { tag: "self-call-is-parent", whyWrong: "This output treats up()'s super.f() like this.f(), running C's own f(). super.f() skips the current class's override.", code: lit(truth.cf, truth.cf, truth.bf) },
        { tag: "super-body-static", whyWrong: `This output binds the g() call inside A.f() to A.g(). Only the super.f() call itself is fixed to the parent; g() inside it still dispatches on the object, a C, so C.g() returns "${gc}".`, code: lit(`CBA${ga}`, `BA${ga}`, truth.bf) },
      ],
      explain: (answer) => `C.f() → "C" + B.f() → "C" + "B" + A.f(), and A.f() calls g() on the C object ("${gc}"). up() runs B.f(). A plain B object uses A.g() ("${ga}"). Output: ${answer}`,
    };
  },
};
