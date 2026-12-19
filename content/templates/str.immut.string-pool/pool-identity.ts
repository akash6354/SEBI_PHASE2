/**
 * Output questions on the Java string pool: == compares references, equals compares contents. Every behaviour
 * used is fixed by the JLS: string literals are interned; a compile-time constant expression ("ab" + "cd", or
 * final String variables initialised with constants) is interned; runtime concatenation and new String(...)
 * create new objects; intern() returns the pooled instance. (Python is excluded on purpose: whether `is` holds
 * for equal strings is implementation-defined.)
 * Each instance prints a random selection of comparisons in random order. Wrong options are executed mutations:
 * runtime concatenation treated as pooled, a final-constant concatenation treated as not pooled, new String
 * treated as returning the pooled literal, and intern() ignored.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "runtimePooled" | "constNotPooled" | "newPooled" | "internIgnored";
type P = { w1: string; w2: string; picks: number[] };

const CMPS = ["a == b", "a == c", "a.equals(c)", "lit == d", "lit == e", "lit == g", "lit == h", "e.equals(lit)", "c == c.intern()", "a == c.intern()"];

function program(p: P, mut: Mut): string {
  const { w1, w2 } = p;
  return [
    "public class Main {",
    "    public static void main(String[] args) {",
    `        String a = "${w1}";`,
    `        String b = "${w1}";`,
    `        String c = ${mut === "newPooled" ? `"${w1}"` : `new String("${w1}")`};`,
    `        String lit = "${w1}${w2}";`,
    `        String d = "${w1}" + "${w2}";`,
    `        String p1 = "${w1}";`,
    `        String e = ${mut === "runtimePooled" ? `"${w1}" + "${w2}"` : `p1 + "${w2}"`};`,
    `        ${mut === "constNotPooled" ? "String" : "final String"} f1 = "${w1}";`,
    `        String g = f1 + "${w2}";`,
    `        String h = ${mut === "internIgnored" ? "e" : "e.intern()"};`,
    ...p.picks.map((k) => `        System.out.println("${CMPS[k]}: " + (${CMPS[k]}));`),
    "    }",
    "}",
  ].join("\n");
}

const LANGS: Lang[] = ["java"];
const WORDS = ["ja", "va", "se", "bi", "fin", "tech", "co", "de", "mar", "ket"];

export const template: Template = {
  id: "tpl-java-string-pool",
  version: "1",
  nodeIds: ["str.immut.string-pool"],
  type: "output",
  subconcepts: ["string-pool-literals", "new-string-separate-object", "compile-time-constant-concat", "intern"],
  languages: LANGS,
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 4646);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const [w1, w2] = r.shuffle(WORDS).slice(0, 2);
    // Always include the comparisons each mutation changes (5, 6, 7 and one of 2/9), plus random extras.
    const must = [4, 5, 6, r.pick([1, 8])];
    const extras = r.shuffle([0, 2, 3, 7, 9].concat([1, 8].filter((x) => !must.includes(x)))).slice(0, { easy: 1, medium: 2, hard: 3, exam_plus: 4 }[difficulty]);
    const picks = r.shuffle([...must, ...extras]);
    const p: P = { w1, w2, picks };
    const code = { java: program(p, null) };
    const lineTags = { java: tagLines(code.java, [["new String", "new-string-separate-object"], ["final String", "compile-time-constant-concat"], ["intern()", "intern"], [`String b = "${w1}"`, "string-pool-literals"]]) };
    const mut = (mm: Mut) => ({ java: program(p, mm) });
    return {
      params: p,
      stem: `In Java, with the strings built as shown (literals, a constant concatenation, a runtime concatenation, a final-constant concatenation, new String and intern), what do the printed comparisons output?`,
      difficulty,
      watchedVars: ["a", "c", "e", "g", "h"],
      code,
      lineTags,
      mutations: [
        { tag: "runtime-concat-pooled", whyWrong: "This output treats p1 + \"" + w2 + "\" as pooled. Concatenation involving a non-final variable happens at run time and creates a new String object, so lit == e is false.", code: mut("runtimePooled") },
        { tag: "constant-concat-not-pooled", whyWrong: "This output treats f1 + \"" + w2 + "\" as a new object. f1 is a final variable initialised with a constant, so the expression is a compile-time constant and refers to the pooled literal.", code: mut("constNotPooled") },
        { tag: "new-string-pooled", whyWrong: "This output treats new String(\"" + w1 + "\") as the pooled literal. new always creates a separate object, so == with the literal is false (equals is still true).", code: mut("newPooled") },
        { tag: "intern-ignored", whyWrong: "This output ignores intern(). e.intern() returns the pooled instance with the same contents, so it is == to the literal.", code: mut("internIgnored") },
      ],
      explain: (answer) => "== compares references. Literals and compile-time constant expressions share the pooled object; runtime concatenation and new String make new objects; intern() returns the pooled one; equals compares characters. Output:\n" + answer,
    };
  },
};
