/**
 * Trace questions on Java field hiding: Base declares x = A and getX(); Child declares its own x = B and
 * getChildX(). Through Base r = new Child() and Child c = (Child) r the program prints r.x, c.x, r.getX(),
 * c.getChildX() and ((Base) c).x. Wrong options are executed mutations: one shared field (fields treated as
 * polymorphic), the cast still reading Child's x, and r.x read from the runtime object.
 */
import { javaProg, programTemplate } from "@/lib/templates/kit";

type P = { A: number; B: number };

function program(_lang: string, p: P, mut: string | null): string {
  const shared = mut === "polymorphic";
  const extra = [
    "    static class Base {",
    `        int x = ${p.A};`,
    "        int getX() { return x; }",
    "    }",
    "    static class Child extends Base {",
    ...(shared ? [`        Child() { x = ${p.B}; }`] : [`        int x = ${p.B};`]),
    "        int getChildX() { return x; }",
    "    }",
  ].join("\n");
  const rx = mut === "runtimeRead" ? "c.x" : "r.x";
  const cast = mut === "castChild" ? "c.x" : "((Base) c).x";
  return javaProg([
    "Base r = new Child();",
    "Child c = (Child) r;",
    `System.out.println(${rx} + " " + c.x + " " + r.getX() + " " + c.getChildX() + " " + ${cast});`,
  ], extra);
}

export const template = programTemplate<P>({
  id: "tpl-hidden-field-reads",
  nodeIds: ["oop.traps.field-hiding"],
  type: "trace",
  subconcepts: ["field-hiding", "field-access-declared-type"],
  languages: ["java"],
  salt: 7547,
  build(r) {
    const A = r.int(1, 9);
    let B = r.int(10, 99);
    if (B % 10 === A) B += 1;
    return { A, B };
  },
  program,
  stem: (p) => `Base has int x = ${p.A} and getX() { return x; }. Child extends Base, declares its own int x = ${p.B} and getChildX() { return x; }. With Base r = new Child() and Child c = (Child) r, the program prints r.x, c.x, r.getX(), c.getChildX() and ((Base) c).x. What is printed?`,
  watchedVars: ["r", "c"],
  lineTags: [["int x = ", "field-hiding"], ["r.x", "field-access-declared-type"]],
  mutations: (p) => [
    { mut: "polymorphic", tag: "fields-are-polymorphic", whyWrong: `This output gives the object one x. Child declares a second field, so a Child holds both: Base's (${p.A}) and its own (${p.B}).` },
    { mut: "castChild", tag: "field-hiding-replaces", whyWrong: `This output reads Child's x through the cast. Field access uses the type of the expression: ((Base) c).x is Base's field, ${p.A}.` },
    { mut: "runtimeRead", tag: "field-overridden", whyWrong: `This output picks r.x by the runtime object. Fields do not dispatch: r is declared Base, so r.x is ${p.A}.` },
  ],
  explain: (p, answer) => `Fields are chosen by the declared type, never by the object: r.x and ((Base) c).x read Base's ${p.A}, c.x reads Child's ${p.B}. getX() is Base code, so it reads Base's x. Output: ${answer}`,
});
