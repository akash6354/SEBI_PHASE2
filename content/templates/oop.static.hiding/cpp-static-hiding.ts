/**
 * Trace questions on C++ name hiding: Base and Child both declare a static id() and a NON-virtual who(); vw() is
 * virtual and overridden; Base::tag() returns id() + vw(). Through Base* r and Child* k (both pointing at one Child),
 * the program prints r->id(), k->id(), r->who() and r->tag(). Wrong options are executed mutations: who() made
 * virtual (dispatch assumed dynamic), Child's id() removed (base always wins) and vw() made non-virtual.
 */
import { cppProg, programTemplate } from "@/lib/templates/kit";

type P = { b: string; c: string; bw: string; cw: string; bv: string; cv: string };

function program(_lang: string, p: P, mut: string | null): string {
  const whoV = mut === "dynamic" ? "virtual " : "";
  const vwV = mut === "declared" ? "" : "virtual ";
  const ov = mut === "declared" ? "" : " override";
  const whoOv = mut === "dynamic" ? " override" : "";
  const extra = [
    "struct Base {",
    `    static std::string id() { return "${p.b}"; }`,
    `    ${whoV}std::string who() const { return "${p.bw}"; }`,
    `    ${vwV}std::string vw() const { return "${p.bv}"; }`,
    "    std::string tag() const { return id() + vw(); }",
    "    virtual ~Base() = default;",
    "};",
    "struct Child : Base {",
    ...(mut === "baseOnly" ? [] : [`    static std::string id() { return "${p.c}"; }`]),
    `    std::string who() const${whoOv} { return "${p.cw}"; }`,
    `    std::string vw() const${ov} { return "${p.cv}"; }`,
    "};",
  ].join("\n");
  return cppProg(
    ["Child c;", "Base* r = &c;", "Child* k = &c;", 'std::cout << r->id() << " " << k->id() << " " << r->who() << " " << r->tag() << std::endl;'],
    extra,
    "#include <iostream>\n#include <string>",
  );
}

export const template = programTemplate<P>({
  id: "tpl-cpp-static-hiding",
  nodeIds: ["oop.static.hiding"],
  type: "trace",
  subconcepts: ["static-method-hiding", "hiding-uses-declared-type"],
  languages: ["cpp"],
  salt: 6157,
  seeds: 96,
  build(r) {
    const [b, c, bw, cw, bv, cv] = r.shuffle(["B", "C", "D", "K", "M", "P", "Q", "R"]).slice(0, 6);
    return { b, c, bw: bw.toLowerCase(), cw: cw.toLowerCase(), bv: bv.toLowerCase(), cv: cv.toLowerCase() };
  },
  program,
  stem: (p) =>
    `C++: Base has static id() returning "${p.b}", non-virtual who() returning "${p.bw}" and virtual vw() returning "${p.bv}"; Base::tag() returns id() + vw(). Child hides id() ("${p.c}") and who() ("${p.cw}") and overrides vw() ("${p.cv}"). With Child c; Base* r = &c; Child* k = &c; the program prints r->id(), k->id(), r->who() and r->tag(). What is printed?`,
  watchedVars: ["r", "k"],
  lineTags: [["static std::string id()", "static-method-hiding"], ["r->id()", "hiding-uses-declared-type"]],
  mutations: (p) => [
    { mut: "dynamic", tag: "static-dispatch-dynamic", whyWrong: `This output follows the object for who(). who() is not virtual, so the call is bound by the pointer's declared type: r is a Base*, so r->who() is "${p.bw}".` },
    { mut: "baseOnly", tag: "static-hiding-all-base", whyWrong: `This output always runs Base::id(). A static call uses the declared type: k is a Child*, so k->id() is Child::id(), "${p.c}".` },
    { mut: "declared", tag: "dynamic-dispatch-ignored", whyWrong: `This output treats vw() as non-virtual. vw() is virtual, so inside Base::tag() the call still reaches Child::vw(): "${p.cv}".` },
  ],
  explain: (p, answer) =>
    `Static and non-virtual calls bind to the declared type (r: Base*, k: Child*; inside Base::tag, id() is Base::id()), while the virtual vw() follows the object (a Child). Output: ${answer}`,
});
