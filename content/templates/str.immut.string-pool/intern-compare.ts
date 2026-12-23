/**
 * Output questions (Java) on string identity and comparison. a is a literal (pooled), b = new String(a) is a
 * separate object, c = b.intern() is the pooled literal again, d is built by RUNTIME concatenation of two
 * substrings (a new object), and a.compareTo(o) is the difference of the first differing characters.
 * All of this is fixed by the JLS / String API. Wrong options are executed mutations that make the wrong
 * belief true: new String(...) shared with the pool, intern() ignored, runtime concatenation pooled,
 * compareTo reduced to its sign.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { MEDIUM_SEEDS, difficultyOf, javaProg } from "@/lib/templates/kit";

type Mut = null | "newPooled" | "internIgnored" | "concatPooled" | "cmpSign";
type P = { a: string; o: string; k: number };

function program(p: P, m: Mut): string {
  return javaProg([
    `String a = "${p.a}";`,
    `String b = ${m === "newPooled" ? "a" : "new String(a)"};`,
    `String c = ${m === "internIgnored" ? "b" : "b.intern()"};`,
    `String d = ${m === "concatPooled" ? `"${p.a}"` : `a.substring(0, ${p.k}) + a.substring(${p.k})`};`,
    `int cmp = ${m === "cmpSign" ? `Integer.signum(a.compareTo("${p.o}"))` : `a.compareTo("${p.o}")`};`,
    'System.out.println((a == b) + " " + a.equals(b) + " " + (a == c) + " " + (a == d) + " " + cmp);',
  ]);
}

const WORDS = ["kite", "lamp", "rover", "sonar", "pixel", "quill", "ember", "delta", "nylon", "wharf"];

export const template: Template = {
  id: "tpl-intern-compare",
  version: "1",
  nodeIds: ["str.immut.string-pool"],
  type: "output",
  subconcepts: ["string-pool-literals", "new-string-separate-object", "intern"],
  languages: ["java"],
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 1213);
    const difficulty = difficultyOf(seed);
    const a = r.pick(WORDS);
    const j = r.int(0, a.length - 1);
    const shift = r.pick([-5, -4, -3, -2, 2, 3, 4, 5]);
    const oc = a.charCodeAt(j) - shift;
    if (oc < 97 || oc > 122) return null;
    const o = a.slice(0, j) + String.fromCharCode(oc) + (difficulty === "exam_plus" ? "zz" : a.slice(j + 1));
    const k = r.int(1, a.length - 1);
    const p: P = { a, o, k };
    const code = { java: program(p, null) };
    const lineTags = { java: tagLines(code.java, [["new String", "new-string-separate-object"], ["intern()", "intern"], [`String a = "`, "string-pool-literals"]]) };
    const mut = (m: Mut) => ({ java: program(p, m) });
    return {
      params: p,
      stem: `Java: a = "${a}", b = new String(a), c = b.intern(), d = a.substring(0, ${k}) + a.substring(${k}), cmp = a.compareTo("${o}"). The program prints a == b, a.equals(b), a == c, a == d and cmp. What is printed?`,
      difficulty,
      watchedVars: ["a", "b", "c", "d", "cmp"],
      code,
      lineTags,
      mutations: [
        { tag: "new-string-pooled", whyWrong: "This output makes new String(a) the same object as a. new always creates a separate object; only its contents are equal.", code: mut("newPooled") },
        { tag: "intern-ignored", whyWrong: "This output treats c as b. intern() returns the pooled copy, which is the literal a itself.", code: mut("internIgnored") },
        { tag: "runtime-concat-pooled", whyWrong: "This output treats d as the pooled literal. Concatenating at run time builds a new String object, so a == d is false.", code: mut("concatPooled") },
        { tag: "compareto-sign-only", whyWrong: "This output reduces compareTo to -1/0/1. It returns the difference of the first differing characters (or of the lengths).", code: mut("cmpSign") },
      ],
      explain: (answer) => `== compares references: a literal is pooled, new String(...) is a new object, intern() returns the pooled one, and runtime concatenation makes a new object. equals compares contents. compareTo returns the char difference at the first mismatch. Output: ${answer}`,
    };
  },
};
