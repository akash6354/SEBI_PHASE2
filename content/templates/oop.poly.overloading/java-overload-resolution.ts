/**
 * Output questions on Java overload resolution with primitive arguments. A random set of overloads among
 * f(int), f(long), f(double), f(Integer), f(Object) (always including double or Object so every call compiles)
 * is called with byte, short, char, int, long and float variables. Java first tries widening only (most
 * specific = narrowest), then boxing. The correct answer comes from javac + running the program; each wrong
 * option is a small program printing what a learner with that misreading predicts for these exact calls.
 */
import { prng, tagLines, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Ov = "int" | "long" | "double" | "Integer" | "Object";
type Arg = "byte" | "short" | "char" | "int" | "long" | "float";
const VAR: Record<Arg, [string, string]> = { byte: ["bt", "byte bt = 1;"], short: ["sh", "short sh = 2;"], char: ["ch", "char ch = 'A';"], int: ["i", "int i = 3;"], long: ["lg", "long lg = 4L;"], float: ["fl", "float fl = 1.5f;"] };
// primitive overloads ordered narrow → wide; which args widen to each
const WIDENS: Record<"int" | "long" | "double", Arg[]> = {
  int: ["byte", "short", "char", "int"],
  long: ["byte", "short", "char", "int", "long"],
  double: ["byte", "short", "char", "int", "long", "float"],
};
const PRIMS = ["int", "long", "double"] as const;

type Mode = "boxingFirst" | "widest" | "exactOnly" | "charBoxed" | "narrowToInt";

function resolve(ovs: Ov[], a: Arg, mode: Mode | null): Ov {
  const widen = (pick: "narrow" | "wide", exact = false): Ov | null => {
    const c = PRIMS.filter((p) => ovs.includes(p) && (exact ? p === a : WIDENS[p].includes(a)));
    if (c.length === 0) return null;
    return pick === "narrow" ? c[0] : c[c.length - 1];
  };
  const box = (): Ov | null => (a === "int" && ovs.includes("Integer") ? "Integer" : ovs.includes("Object") ? "Object" : null);
  if (mode === "boxingFirst") return box() ?? widen("narrow")!;
  if (mode === "widest") return widen("wide") ?? box()!;
  if (mode === "charBoxed" && a === "char") return box() ?? widen("narrow")!;
  if (mode === "narrowToInt" && (a === "long" || a === "float") && ovs.includes("int")) return "int";
  if (mode === "exactOnly") return widen("narrow", true) ?? box() ?? widen("narrow")!;
  return widen("narrow") ?? box()!;
}

function program(ovs: Ov[], args: Arg[]): string {
  const decls = [...new Set(args)].map((a) => "        " + VAR[a][1]);
  return JAVA_MAIN(
    [...decls, ...args.map((a) => `        f(${VAR[a][0]});`), "        System.out.println();"].join("\n"),
    ["    static String sep = \"\";", ...ovs.map((o) => `    static void f(${o} x) { System.out.print(sep + "${o}"); sep = " "; }`)].join("\n"),
  );
}

const literal = (text: string) => JAVA_MAIN(`        System.out.println("${text}");`);

export const template: Template = {
  id: "tpl-java-overload-resolution",
  version: "1",
  nodeIds: ["oop.poly.overloading"],
  type: "output",
  subconcepts: ["overload-signature", "overload-exact-vs-promotion"],
  languages: ["java"] as Lang[],
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 8088);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const k = { easy: 3, medium: 3, hard: 4, exam_plus: 4 }[difficulty];
    const all: Ov[] = ["int", "long", "double", "Integer", "Object"];
    const chosen = r.shuffle([...all]).slice(0, k);
    const ovs = all.filter((o) => chosen.includes(o));
    if (!ovs.includes("double") && !ovs.includes("Object")) return null;
    const nCalls = { easy: 3, medium: 3, hard: 4, exam_plus: 4 }[difficulty];
    const args = r.shuffle(["byte", "short", "char", "int", "long", "float"] as Arg[]).slice(0, nCalls);
    const truth = args.map((a) => resolve(ovs, a, null)).join(" ");
    const lit = (m: Mode) => {
      const t = args.map((a) => resolve(ovs, a, m)).join(" ");
      return { java: t === truth ? program(ovs, args) : literal(t) };
    };
    const code = { java: program(ovs, args) };
    return {
      params: { ovs, args },
      stem: `Overloads: ${ovs.map((o) => `f(${o})`).join(", ")}. f is called with ${args.map((a) => `a ${a}`).join(", ")} variable, in that order; each overload prints its parameter type. What is printed?`,
      difficulty,
      watchedVars: [],
      code,
      lineTags: { java: tagLines(code.java, [["static void f(", "overload-signature"], ["f(", "overload-exact-vs-promotion"]]) },
      mutations: [
        { tag: "java-boxing-before-widening", whyWrong: "This output prefers boxing (f(Integer) / f(Object)) over widening. Java first looks for a match using widening only; boxing is tried only if none exists.", code: lit("boxingFirst") },
        { tag: "promotion-ignored", whyWrong: "This output widens to the WIDEST available type. Among applicable widening overloads, Java picks the most specific — the narrowest type the argument widens to.", code: lit("widest") },
        { tag: "promotion-ignored", whyWrong: "This output skips widening when there is no exact match and goes straight to boxing. byte/short/char widen to int, int to long, float to double, before any boxing is considered.", code: lit("exactOnly") },
      ].concat([
        { tag: "promotion-ignored", whyWrong: "This output treats char as non-numeric, so it boxes to Character (→ Object). A char widens to int (then long, float, double) like any other integral type.", code: lit("charBoxed") },
        { tag: "implicit-narrowing", whyWrong: "This output sends a long or float to f(int). Java never narrows implicitly when choosing an overload; long and float only widen (to float/double).", code: lit("narrowToInt") },
      ]),
      explain: (answer) => "Phase 1 (no boxing): pick the narrowest primitive overload the argument widens to (byte/short/char → int → long → float → double). Only if none applies, phase 2 boxes (int → Integer, else → Object). Output: " + answer,
    };
  },
};
