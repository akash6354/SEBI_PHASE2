/**
 * Output questions on what is bound statically and what dynamically. Base and Derived both declare a field x
 * (different values) and a method get() returning x; Derived overrides get(). Through a base-typed reference
 * to a Derived object: the FIELD comes from the declared type, the overridden method from the object.
 *   Java: b.x, b.get(), ((Derived) b).x, ((Base) b).get().
 *   C++: b->x, b->get() (virtual), static_cast<Derived*>(b)->x, b->nv() (non-virtual, hidden in Derived).
 * The answer comes from execution; wrong options print what each misreading predicts.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { MEDIUM_SEEDS, cppProg, difficultyOf, javaProg, literal } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type P = { a: number; d: number; n1: number; n2: number };

function program(lang: Lang, v: P): string {
  if (lang === "java") {
    const extra = [
      "    static class Base {",
      `        int x = ${v.a};`,
      "        int get() { return x; }",
      "    }",
      "    static class Derived extends Base {",
      `        int x = ${v.d};`,
      "        @Override int get() { return x; }",
      "    }",
    ].join("\n");
    return javaProg(["Base b = new Derived();", 'System.out.println(b.x + " " + b.get() + " " + ((Derived) b).x + " " + ((Base) b).get());'], extra);
  }
  const extra = [
    "struct Base {",
    `    int x = ${v.a};`,
    "    virtual int get() const { return x; }",
    `    int nv() const { return ${v.n1}; }`,
    "    virtual ~Base() = default;",
    "};",
    "struct Derived : Base {",
    `    int x = ${v.d};`,
    "    int get() const override { return x; }",
    `    int nv() const { return ${v.n2}; }`,
    "};",
  ].join("\n");
  return cppProg(["Derived obj;", "Base *b = &obj;", 'std::cout << b->x << " " << b->get() << " " << static_cast<Derived *>(b)->x << " " << b->nv() << std::endl;'], extra);
}

const LANGS: Lang[] = ["cpp", "java"];

export const template: Template = {
  id: "tpl-field-vs-method",
  version: "1",
  nodeIds: ["oop.poly.casting-binding"],
  type: "output",
  subconcepts: ["fields-bound-statically", "static-vs-dynamic-binding", "upcasting"],
  languages: LANGS,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 3163);
    const difficulty = difficultyOf(seed);
    const v: P = { a: r.int(1, 40), d: r.int(41, 90), n1: r.int(1, 4), n2: r.int(5, 9) };
    const code: Partial<Record<Lang, string>> = { java: program("java", v), cpp: program("cpp", v) };
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) lineTags[l] = tagLines(code[l]!, [["Base b = new Derived()", "upcasting"], ["Base *b = &obj", "upcasting"], [`int x = ${v.d}`, "fields-bound-statically"], ["@Override", "static-vs-dynamic-binding"], ["override", "static-vs-dynamic-binding"]]);
    const { a, d, n1, n2 } = v;
    const lit = (java: string | null, cpp: string | null) => Object.fromEntries([...(java ? [["java", literal("java", java)]] : []), ...(cpp ? [["cpp", literal("cpp", cpp)]] : [])]);
    return {
      params: v,
      stem: `Base declares x = ${a} and get() { return x; }; Derived declares its own x = ${d} and overrides get() the same way.${" "}A base-typed reference b points to a Derived object. ${"Java prints b.x, b.get(), ((Derived) b).x, ((Base) b).get(); C++ prints b->x, b->get() (virtual), static_cast<Derived*>(b)->x and b->nv(), where nv() is non-virtual and returns " + n1 + " in Base and " + n2 + " in Derived."} What is printed?`,
      difficulty,
      watchedVars: ["b"],
      code,
      lineTags,
      mutations: [
        { tag: "fields-are-polymorphic", whyWrong: `This output reads Derived's x through the base-typed reference. Fields are not overridden: b.x uses the declared type Base, so it is ${a}.`, code: lit(`${d} ${d} ${d} ${d}`, `${d} ${d} ${d} ${n1}`) },
        { tag: "dynamic-dispatch-ignored", whyWrong: `This output runs Base.get() because b is declared as Base. An overridden method is chosen by the object's runtime type: Derived.get() returns ${d}.`, code: lit(`${a} ${a} ${d} ${a}`, `${a} ${a} ${d} ${n1}`) },
        { tag: "upcast-changes-dispatch", whyWrong: "This output lets the cast to Base pick Base's method. A cast changes only the static type; the object is still a Derived, so the override runs.", code: lit(`${a} ${d} ${d} ${a}`, null) },
        { tag: "static-binding-assumed-dynamic", whyWrong: `This output runs Derived::nv(). nv() is not virtual, so a call through Base* binds to Base::nv() at compile time and returns ${n1}.`, code: lit(null, `${a} ${d} ${d} ${n2}`) },
      ],
      explain: (answer, lang) => `Fields are bound by the declared type (b.x = ${a}; after the cast to Derived, ${d}). ${lang === "java" ? "get() is overridden, so it always runs Derived's version." : `get() is virtual, so it runs Derived's version; nv() is not, so Base::nv() (${n1}) runs.`} Output: ${answer}`,
    };
  },
};
