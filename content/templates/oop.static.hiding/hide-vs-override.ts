/**
 * Output questions (Java) on static method hiding vs instance method overriding. A and B both declare a
 * static who() and an instance me(); B's versions hide/override A's. Calls are made through an A-typed
 * reference to a B, a B-typed reference, a class name, and a null A reference (a static call through null
 * does not throw). The answer comes from execution; wrong options print what each misreading predicts.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { MEDIUM_SEEDS, difficultyOf, javaProg, literal } from "@/lib/templates/kit";

type P = { a: string; b: string; ma: string; mb: string; calls: string[] };

const CALLS: Record<string, { src: string; truth: (p: P) => string; dyn: (p: P) => string }> = {
  refWho: { src: "ref.who()", truth: (p) => p.a, dyn: (p) => p.b },
  refMe: { src: "ref.me()", truth: (p) => p.mb, dyn: (p) => p.mb },
  bWho: { src: "bref.who()", truth: (p) => p.b, dyn: (p) => p.b },
  aWho: { src: "A.who()", truth: (p) => p.a, dyn: (p) => p.a },
  nullWho: { src: "nothing.who()", truth: (p) => p.a, dyn: (p) => p.a },
  castWho: { src: "((A) bref).who()", truth: (p) => p.a, dyn: (p) => p.b },
};

function program(p: P): string {
  const extra = [
    "    static class A {",
    `        static String who() { return "${p.a}"; }`,
    `        String me() { return "${p.ma}"; }`,
    "    }",
    "    static class B extends A {",
    `        static String who() { return "${p.b}"; }`,
    `        @Override String me() { return "${p.mb}"; }`,
    "    }",
  ].join("\n");
  return javaProg([
    "A ref = new B();",
    "B bref = new B();",
    "A nothing = null;",
    `System.out.println(${p.calls.map((c) => CALLS[c].src).join(' + " " + ')});`,
  ], extra);
}

export const template: Template = {
  id: "tpl-static-hiding",
  version: "1",
  nodeIds: ["oop.static.hiding"],
  type: "output",
  subconcepts: ["static-method-hiding", "hiding-uses-declared-type"],
  languages: ["java"],
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 6151);
    const difficulty = difficultyOf(seed);
    const [a, b, ma, mb] = r.shuffle(["A1", "B1", "a-me", "b-me", "Ax", "Bx"]).slice(0, 4);
    // refWho, refMe and bWho are always asked so that each misreading changes the output
    const extras = difficulty === "easy" ? [] : r.shuffle(["aWho", "castWho", ...(difficulty === "medium" ? [] : ["nullWho"])]).slice(0, 1);
    const calls = r.shuffle(["refWho", "refMe", "bWho", ...extras]);
    const p: P = { a, b, ma, mb, calls };
    const code = { java: program(p) };
    const lineTags = { java: tagLines(code.java, [["static String who", "static-method-hiding"], ["A ref = new B()", "hiding-uses-declared-type"]]) };
    const line = (f: (c: string) => string) => calls.map(f).join(" ");
    const lit = (t: string) => ({ java: literal("java", t) });
    return {
      params: p,
      stem: `Java: A has static who() returning "${a}" and instance me() returning "${ma}"; B extends A with static who() returning "${b}" and an overriding me() returning "${mb}". With A ref = new B(), B bref = new B() and A nothing = null, what does printing ${calls.map((c) => CALLS[c].src).join(", ")} (space-separated) show?`,
      difficulty,
      watchedVars: ["ref", "bref"],
      code,
      lineTags,
      mutations: [
        { tag: "static-dispatch-dynamic", whyWrong: "This output picks B's static who() from the runtime object. Static methods are hidden, not overridden: the call is bound to the declared type of the reference.", code: lit(line((c) => CALLS[c].dyn(p))) },
        { tag: "dynamic-dispatch-ignored", whyWrong: `This output runs A's me() for the A-typed reference. me() is an instance method that B overrides, so the B object's version (${mb}) runs.`, code: lit(line((c) => (c === "refMe" ? ma : CALLS[c].truth(p)))) },
        ...(calls.includes("nullWho")
          ? [{ tag: "static-null-access-npe", whyWrong: "This output expects a NullPointerException. A static call through a reference uses only its declared type; the null value is never dereferenced.", code: lit("Exception in thread \"main\" java.lang.NullPointerException") }]
          : [{ tag: "static-hiding-all-base", whyWrong: `This output gives A's who() even for a B-typed reference. Hiding uses the declared type: bref is declared B, so B.who() (${b}) runs.`, code: lit(line((c) => (c === "bWho" ? a : c === "refMe" ? mb : CALLS[c].truth(p)))) }]),
      ],
      explain: (answer) => `Static methods are chosen by the declared (compile-time) type: A-typed references call A.who(), B-typed ones B.who(), even when the reference is null. Instance methods are chosen by the object: ref.me() runs B's override. Output: ${answer}`,
    };
  },
};
