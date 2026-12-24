/**
 * Trace questions on Java overload resolution: f(long) vs f(Integer) for an int literal (widening beats boxing),
 * g(double) vs g(float) for a decimal literal (1.5 is a double), and h(int) vs h(String) for a char (char widens
 * to int). The calls are printed in a random order. Wrong options are executed mutations: f(long) removed so
 * boxing wins, the literal written as a float, and the char passed as a String.
 */
import { javaProg, programTemplate } from "@/lib/templates/kit";

type P = { n: number; d: string; ch: string; order: number[] };

function program(_lang: string, p: P, mut: string | null): string {
  const extra = [
    ...(mut === "boxing" ? [] : ['    static String f(long x) { return "long"; }']),
    '    static String f(Integer x) { return "Integer"; }',
    '    static String g(double x) { return "double"; }',
    '    static String g(float x) { return "float"; }',
    '    static String h(int x) { return "int"; }',
    '    static String h(String x) { return "String"; }',
  ].join("\n");
  const calls = [`f(${p.n})`, mut === "floatLit" ? `g(${p.d}f)` : `g(${p.d})`, mut === "charString" ? `h(String.valueOf('${p.ch}'))` : `h('${p.ch}')`];
  return javaProg([`System.out.println(${p.order.map((i) => calls[i]).join(' + " " + ')});`], extra);
}

export const template = programTemplate<P>({
  id: "tpl-overload-three-picks",
  nodeIds: ["oop.traps.overload-promotion"],
  type: "trace",
  subconcepts: ["boxing-vs-widening", "float-double-literal", "char-to-int-promotion"],
  languages: ["java"],
  salt: 9931,
  build(r) {
    return { n: r.int(2, 99), d: `${r.int(1, 9)}.${r.int(1, 9)}`, ch: r.pick(["a", "x", "7", "Q"]), order: r.shuffle([0, 1, 2]) };
  },
  program,
  stem: (p) => {
    const c = [`f(${p.n})`, `g(${p.d})`, `h('${p.ch}')`];
    return `Overloads: f(long) and f(Integer); g(double) and g(float); h(int) and h(String). Each returns the name of its parameter type. The program prints ${p.order.map((i) => c[i]).join(", ")}. What is printed?`;
  },
  watchedVars: [],
  lineTags: [["f(long x)", "boxing-vs-widening"], ["g(double x)", "float-double-literal"], ["h(int x)", "char-to-int-promotion"]],
  mutations: (p) => [
    { mut: "boxing", tag: "boxing-preferred", whyWrong: `This output boxes ${p.n} to Integer. Java tries widening (int → long) before boxing, so f(long) wins.` },
    { mut: "floatLit", tag: "float-literal-default", whyWrong: `This output treats ${p.d} as a float. A decimal literal without f is a double, so g(double) is chosen.` },
    { mut: "charString", tag: "char-is-string", whyWrong: `This output treats '${p.ch}' as a String. A char is a numeric type that widens to int; it never converts to String.` },
  ],
  explain: (_p, answer) => `Phase 1 of Java overload resolution allows only widening: int → long, char → int, and a double literal matches double exactly. Boxing is tried only if nothing matches. Output: ${answer}`,
});
