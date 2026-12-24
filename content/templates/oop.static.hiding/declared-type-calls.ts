/**
 * Trace questions on Java static-method hiding: Base and Child both declare static id() and instance who(); Base's
 * instance method tag() calls id() + who(). Through a Base reference to a Child and a Child reference, the program
 * prints r.id(), k.id(), r.who() and r.tag(). Wrong options are executed mutations: id() made an instance method
 * (dynamic dispatch), Child's id() removed (base always wins), and who() made static (declared type decides).
 */
import { javaProg, programTemplate } from "@/lib/templates/kit";

type P = { b: string; c: string; bw: string; cw: string };

function program(_lang: string, p: P, mut: string | null): string {
  const idSt = mut === "dynamic" ? "" : "static ";
  const whoSt = mut === "declared" ? "static " : "";
  const extra = [
    "    static class Base {",
    `        ${idSt}String id() { return "${p.b}"; }`,
    `        ${whoSt}String who() { return "${p.bw}"; }`,
    "        String tag() { return id() + who(); }",
    "    }",
    "    static class Child extends Base {",
    ...(mut === "baseOnly" ? [] : [`        ${idSt}String id() { return "${p.c}"; }`]),
    `        ${whoSt}String who() { return "${p.cw}"; }`,
    "    }",
  ].join("\n");
  return javaProg([
    "Base r = new Child();",
    "Child k = new Child();",
    'System.out.println(r.id() + " " + k.id() + " " + r.who() + " " + r.tag());',
  ], extra);
}

export const template = programTemplate<P>({
  id: "tpl-static-declared-calls",
  nodeIds: ["oop.static.hiding"],
  type: "trace",
  subconcepts: ["static-method-hiding", "hiding-uses-declared-type"],
  languages: ["java"],
  salt: 6131,
  build(r) {
    const [b, c, bw, cw] = r.shuffle(["B", "C", "X", "Y", "P", "Q"]).slice(0, 4);
    return { b, c, bw: bw.toLowerCase(), cw: cw.toLowerCase() };
  },
  program,
  stem: (p) => `Base has static id() returning "${p.b}" and instance who() returning "${p.bw}"; Child hides id() with "${p.c}" and overrides who() with "${p.cw}"; Base.tag() returns id() + who(). With Base r = new Child() and Child k = new Child(), the program prints r.id(), k.id(), r.who() and r.tag(). What is printed?`,
  watchedVars: ["r", "k"],
  lineTags: [["static String id()", "static-method-hiding"], ["r.id()", "hiding-uses-declared-type"]],
  mutations: (p) => [
    { mut: "dynamic", tag: "static-dispatch-dynamic", whyWrong: `This output chooses id() by the runtime object. Static methods are hidden, not overridden: r is declared Base, so r.id() is "${p.b}", and inside Base, id() means Base.id().` },
    { mut: "baseOnly", tag: "static-hiding-all-base", whyWrong: `This output always runs the base id(). A static call uses the declared type of the reference: k is declared Child, so k.id() is "${p.c}".` },
    { mut: "declared", tag: "dynamic-dispatch-ignored", whyWrong: `This output picks who() by the declared type. who() is an instance method, so it is overridden and r.who() runs Child's version: "${p.cw}".` },
  ],
  explain: (p, answer) => `Static calls bind to the declared type (r: Base, k: Child; inside Base.tag, id() is Base's), while instance calls follow the object (always Child). Output: ${answer}`,
});
