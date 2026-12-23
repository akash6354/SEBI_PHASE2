/**
 * Output questions on calling an overridable method from a base constructor. B's constructor prints
 * "B" + tag(); D overrides tag() to return a prefix + D's field v, then D's constructor prints "D" + tag().
 *   Java: the call dispatches to D.tag(), but D's field initialiser has not run yet, so v is null.
 *   C++: during B's constructor the object is still a B, so B::tag() runs.
 *   Python: D.__init__ calls super().__init__() first and sets self.v after it, so D.tag() runs but sees the
 *   class attribute v = "unset".
 * Wrong options are executed mutations (Java/Python) or programs printing the modelled misreading (C++, where
 * running D::tag() early would be undefined): fields assumed initialised, dispatch assumed static, derived
 * body assumed to run first.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg, literal } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type P = { bt: string; pre: string; v: string; after: string };

function java(p: P, m: null | "fieldReady" | "noDispatch"): string {
  const extra = [
    "    static class B {",
    `        B() { System.out.print("B" + tag() + " "); }`,
    `        ${m === "noDispatch" ? "private " : ""}String tag() { return "${p.bt}"; }`,
    "    }",
    "    static class D extends B {",
    `        ${m === "fieldReady" ? "static " : ""}String v = "${p.v}";`,
    `        D() { super(); System.out.print("D" + tag() + " "); }`,
    `        ${m === "noDispatch" ? "" : "@Override "}String tag() { return "${p.pre}" + v; }`,
    "    }",
  ].join("\n");
  return javaProg(["B obj = new D();", `System.out.println("${p.after}" + obj.tag().length());`], extra);
}

function cpp(p: P): string {
  const extra = [
    "struct B {",
    `    B() { std::cout << "B" << tag() << " "; }`,
    `    virtual std::string tag() const { return "${p.bt}"; }`,
    "    virtual ~B() = default;",
    "};",
    "struct D : B {",
    `    std::string v = "${p.v}";`,
    `    D() { std::cout << "D" << tag() << " "; }`,
    `    std::string tag() const override { return "${p.pre}" + v; }`,
    "};",
  ].join("\n");
  return cppProg(["D d;", "const B &obj = d;", `std::cout << "${p.after}" << obj.tag().size() << std::endl;`], extra, "#include <iostream>\n#include <string>");
}

function python(p: P, m: null | "baseOnly" | "vEarly"): string {
  return [
    "class B:",
    "    def __init__(self):",
    `        print("B" + ${m === "baseOnly" ? "B.tag(self)" : "self.tag()"}, end=" ")`,
    "    def tag(self):",
    `        return "${p.bt}"`,
    "",
    "class D(B):",
    '    v = "unset"',
    "    def __init__(self):",
    ...(m === "vEarly" ? [`        self.v = "${p.v}"`, "        super().__init__()"] : ["        super().__init__()", `        self.v = "${p.v}"`]),
    `        print("D" + self.tag(), end=" ")`,
    "    def tag(self):",
    `        return "${p.pre}" + self.v`,
    "",
    "obj = D()",
    `print("${p.after}" + str(len(obj.tag())))`,
  ].join("\n");
}

export const template: Template = {
  id: "tpl-ctor-dispatch",
  version: "1",
  nodeIds: ["oop.poly.overriding"],
  type: "output",
  subconcepts: ["override-in-constructor", "dynamic-dispatch", "virtual-function-cpp", "method-overriding"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 8819);
    const difficulty = difficultyOf(seed);
    const bt = r.pick(["base", "b0", "plain", "root"]);
    const pre = r.pick(["x", "d:", "sub-", "k"]);
    const v = r.pick(["red", "blue", "go", "seven", "ok"]) + r.int(1, 9);
    const after = r.pick(["len=", "n=", "size="]);
    const p: P = { bt, pre, v, after };
    const n = (pre + v).length;
    const code: Partial<Record<Lang, string>> = { java: java(p, null), cpp: cpp(p), python: python(p, null) };
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) lineTags[l] = tagLines(code[l]!, [['"B" +', "override-in-constructor"], ['"B" <<', "override-in-constructor"], ["virtual std::string tag", "virtual-function-cpp"], ["@Override", "method-overriding"], ["def tag", "method-overriding"]]);
    const full = `B${pre}${v} D${pre}${v} ${after}${n}`;
    return {
      params: p,
      stem: `B's constructor prints "B" + tag(); D overrides tag() to return "${pre}" + v, where v = "${v}" is D's field, and D's constructor prints "D" + tag(). A D object is created and then the length of tag() is printed via a base-typed reference. What is printed?`,
      difficulty,
      watchedVars: ["v"],
      code,
      lineTags,
      mutations: [
        { tag: "ctor-virtual-call", whyWrong: "This output assumes D's override already sees D's value while B's constructor runs. Java: the call reaches D.tag() but v is still null, because field initialisers run only after super() returns. C++: the object is still a B, so B::tag() runs. Python: self.v is assigned only after super().__init__() returns, so the class attribute is seen.", code: { java: java(p, "fieldReady"), cpp: literal("cpp", full), python: python(p, "vEarly") } },
        { tag: "dynamic-dispatch-ignored", whyWrong: "This output runs B's version where D's override applies. Java and Python dispatch on the runtime type even inside B's constructor; in C++ only B's own constructor sees B::tag(), while D's constructor and later calls through a B& run D::tag().", code: { java: java(p, "noDispatch"), cpp: literal("cpp", `B${bt} D${bt} ${after}${bt.length}`), python: python(p, "baseOnly") } },
        { tag: "ctor-order-derived-first", whyWrong: "This output prints D's line before B's. The base constructor body always finishes before the derived constructor's body continues.", code: Object.fromEntries(LANGS3.map((l) => [l, literal(l, `D${pre}${v} B${l === "cpp" ? bt : pre + (l === "java" ? "null" : "unset")} ${after}${n}`)])) },
      ],
      explain: (answer, lang) => (lang === "java"
        ? "Java: B() calls tag(), which dispatches to D.tag(), but D's field v is assigned only after super() returns, so it is still null. "
        : lang === "cpp"
          ? "C++: while B's constructor runs, the object's dynamic type is B, so the virtual call runs B::tag(). "
          : "Python: self.tag() in B.__init__ runs D.tag(), but self.v is assigned only after super().__init__() returns, so the class attribute \"unset\" is read. ") + "Output: " + answer,
    };
  },
};
