/**
 * Output questions on method overriding and dispatch. A has who() and show() (show prints, then calls who());
 * B overrides who(), sometimes calling the base version first. Calls go through a base-typed reference to a
 * B object, a plain A object, and (harder) a copy of b into an A-typed variable — a sliced object in C++,
 * just another reference in Java/Python. In C++ who() is virtual or not at random.
 * The correct answer always comes from running the real program. Each wrong option is a small program that
 * prints what a learner holding that misconception predicts for this exact code; it is executed like the rest.
 */
import { prng, tagLines, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type OpK = "refWho" | "refShow" | "baseWho" | "slice";
type P = { virt: boolean; superCall: boolean; ops: OpK[] };

function cpp(p: P): string {
  let s = 0;
  const line = (o: OpK) => (o === "refWho" ? "r.who();" : o === "refShow" ? "r.show();" : o === "baseWho" ? "a.who();" : `A s${++s} = b; s${s}.who();`);
  return [
    "#include <iostream>",
    "const char *sep = \"\";",
    "void say(const char *t) { std::cout << sep << t; sep = \" \"; }",
    "struct A {",
    `    ${p.virt ? "virtual " : ""}void who() { say("A.who"); }`,
    "    void show() { say(\"A.show\"); who(); }",
    "    virtual ~A() {}",
    "};",
    "struct B : A {",
    `    void who()${p.virt ? " override" : ""} { ${p.superCall ? "A::who(); " : ""}say("B.who"); }`,
    "};",
    "int main() {",
    "    B b;",
    "    A a;",
    "    A &r = b;",
    ...p.ops.map((o) => "    " + line(o)),
    "    std::cout << std::endl;",
    "    return 0;",
    "}",
  ].join("\n");
}

function java(p: P): string {
  let s = 0;
  const line = (o: OpK) => (o === "refWho" ? "r.who();" : o === "refShow" ? "r.show();" : o === "baseWho" ? "a.who();" : `A s${++s} = b; s${s}.who();`);
  return JAVA_MAIN(
    ["        B b = new B();", "        A a = new A();", "        A r = b;", ...p.ops.map((o) => "        " + line(o)), "        System.out.println();"].join("\n"),
    [
      "    static String sep = \"\";",
      "    static void say(String t) { System.out.print(sep + t); sep = \" \"; }",
      "    static class A {",
      "        void who() { say(\"A.who\"); }",
      "        void show() { say(\"A.show\"); who(); }",
      "    }",
      "    static class B extends A {",
      `        @Override void who() { ${p.superCall ? "super.who(); " : ""}say("B.who"); }`,
      "    }",
    ].join("\n"),
  );
}

function python(p: P): string {
  let s = 0;
  const line = (o: OpK) => (o === "refWho" ? ["r.who()"] : o === "refShow" ? ["r.show()"] : o === "baseWho" ? ["a.who()"] : [`s${++s} = b`, `s${s}.who()`]);
  return [
    "out = []",
    "class A:",
    "    def who(self):",
    "        out.append(\"A.who\")",
    "    def show(self):",
    "        out.append(\"A.show\")",
    "        self.who()",
    "class B(A):",
    "    def who(self):",
    ...(p.superCall ? ["        super().who()"] : []),
    "        out.append(\"B.who\")",
    "b = B()",
    "a = A()",
    "r = b",
    ...p.ops.flatMap(line),
    "print(\" \".join(out))",
  ].join("\n");
}

type Model = { dynamicRef: boolean; dynamicSelf: boolean; superCall: boolean; sliceIsB: boolean };

function model(p: P, m: Model): string {
  const t: string[] = [];
  const who = (isB: boolean) => {
    if (!isB) { t.push("A.who"); return; }
    if (m.superCall) t.push("A.who");
    t.push("B.who");
  };
  for (const o of p.ops) {
    if (o === "refWho") who(m.dynamicRef);
    else if (o === "refShow") { t.push("A.show"); who(m.dynamicSelf); }
    else if (o === "baseWho") who(false);
    else who(m.sliceIsB);
  }
  return t.join(" ");
}

function literal(lang: Lang, text: string): string {
  if (lang === "python") return `print("${text}")`;
  if (lang === "java") return JAVA_MAIN(`        System.out.println("${text}");`);
  return CPP_MAIN(`    std::cout << "${text}" << std::endl;`);
}

const LANGS: Lang[] = ["cpp", "java", "python"];

export const template: Template = {
  id: "tpl-dispatch-trace",
  version: "1",
  nodeIds: ["oop.poly.overriding"],
  type: "output",
  subconcepts: ["method-overriding", "virtual-function-cpp", "dynamic-dispatch", "non-virtual-static-binding"],
  languages: LANGS,
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 4711);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const base: OpK[] = { easy: ["refWho", "refShow"], medium: ["refWho", "refShow", "baseWho"], hard: ["refWho", "refShow", "slice"], exam_plus: ["refWho", "refShow", "baseWho", "slice"] }[difficulty] as OpK[];
    const p: P = { virt: difficulty === "easy" || difficulty === "medium" ? true : r.chance(0.5), superCall: r.chance(0.5), ops: r.shuffle(base) };
    const code: Partial<Record<Lang, string>> = { cpp: cpp(p), java: java(p), python: python(p) };
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) lineTags[l] = tagLines(code[l]!, [["virtual void who", "virtual-function-cpp"], ["void who() {", "non-virtual-static-binding"], ["override", "method-overriding"], ["@Override", "method-overriding"], ["r.who()", "dynamic-dispatch"], ["r.show()", "dynamic-dispatch"]]);
    // the true semantics per language, as a model; mutations flip one aspect of it
    const truth = (l: Lang): Model => {
      const dyn = l === "cpp" ? p.virt : true;
      return { dynamicRef: dyn, dynamicSelf: dyn, superCall: p.superCall, sliceIsB: l !== "cpp" };
    };
    const lit = (f: (l: Lang, t: Model) => Model) => Object.fromEntries(LANGS.map((l) => [l, literal(l, model(p, f(l, truth(l))))]));
    return {
      params: p,
      stem: `B overrides who()${p.superCall ? " and calls the base version first" : ""}; show() is defined only in A and calls who(). r is an A-typed reference to a B object${p.ops.includes("slice") ? "; s1 is an A-typed variable initialised from b" : ""}. What is printed?`,
      difficulty,
      watchedVars: [],
      code,
      lineTags,
      mutations: [
        { tag: "dynamic-dispatch-ignored", whyWrong: "This output lets the declared type (A) pick the method. For an overridden (C++: virtual) method, the object's actual class decides: r refers to a B, so B's who() runs.", code: lit((_l, t) => ({ ...t, dynamicRef: false, dynamicSelf: false })) },
        { tag: "static-binding-assumed-dynamic", whyWrong: "C++: this output treats who() as virtual. Without virtual, a call through an A reference (or inside A::show) is bound at compile time to A::who.", code: lit((_l, t) => ({ ...t, dynamicRef: true, dynamicSelf: true })) },
        { tag: "dynamic-dispatch-ignored", whyWrong: "This output binds the who() call inside show() to A's version. A call on this/self inside a base method still dispatches on the actual object (when the method is overridable).", code: lit((_l, t) => ({ ...t, dynamicSelf: false })) },
        { tag: "super-call-forgotten", whyWrong: p.superCall ? "This output skips the explicit base call. B's who() calls the base version first, so A.who is printed before B.who." : "This output also runs the base who(). An override replaces the base method; the base version runs only if the override calls it.", code: lit((_l, t) => ({ ...t, superCall: !t.superCall })) },
        { tag: "object-slicing", whyWrong: "C++: this output treats s1 as still being a B. A s1 = b; copies only the A part (slicing), so s1.who() is A's version.", code: lit((l, t) => ({ ...t, sliceIsB: l === "cpp" ? true : t.sliceIsB })) },
        { tag: "reference-copy-assumed", whyWrong: "Java/Python: this output treats s1 = b as making a separate A object. It copies the reference, so s1 refers to the same B object and B's who() runs.", code: lit((l, t) => ({ ...t, sliceIsB: l === "cpp" ? t.sliceIsB : false })) },
      ],
      explain: (answer) => "Overridden methods dispatch on the object's actual class — always in Java and Python, and in C++ only for virtual functions (non-virtual calls bind to the declared type). A call to who() inside show() follows the same rule. In C++, A s1 = b slices the object; in Java/Python it copies the reference. Output: " + answer,
    };
  },
};
