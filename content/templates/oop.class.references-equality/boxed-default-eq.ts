/**
 * Output questions on identity vs value equality beyond plain arrays/lists.
 *   Java: Integer.valueOf caches -128..127 (JLS), so == on two boxed values from the cache is true and outside it
 *   false, while equals compares values; a class compares identity in equals() unless it overrides it.
 *   Python: a class compares identity with == unless it defines __eq__; @dataclass generates a field-by-field
 *   __eq__ (not with eq=False); `is` always tests identity.
 * Each instance varies which values are cached and which classes define equality. The answer comes from
 * execution; wrong options print what each misreading predicts (computed per instance, distinct ones kept).
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { MEDIUM_SEEDS, difficultyOf, javaProg, literal } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type P = { u: number; w: number; v: number; ptEq: boolean; plainEq: boolean; dcEq: boolean };

function java(p: P): string {
  const eq = p.ptEq ? " @Override public boolean equals(Object o) { return o instanceof Pt && ((Pt) o).x == x; } @Override public int hashCode() { return x; }" : "";
  return javaProg([
    `Integer a = Integer.valueOf(${p.u}), b = Integer.valueOf(${p.u});`,
    `Integer c = Integer.valueOf(${p.w}), d = Integer.valueOf(${p.w});`,
    `Pt p = new Pt(${p.v}), q = new Pt(${p.v});`,
    'System.out.println((a == b) + " " + (c == d) + " " + c.equals(d) + " " + p.equals(q));',
  ], `    static class Pt { final int x; Pt(int x) { this.x = x; }${eq} }`);
}

function python(p: P): string {
  return [
    "from dataclasses import dataclass",
    "",
    "class Pt:",
    "    def __init__(self, x):",
    "        self.x = x",
    ...(p.plainEq ? ["    def __eq__(self, other):", "        return self.x == other.x"] : []),
    "",
    p.dcEq ? "@dataclass" : "@dataclass(eq=False)",
    "class DPt:",
    "    x: int",
    "",
    `p, q = Pt(${p.v}), Pt(${p.v})`,
    `r, s = DPt(${p.v}), DPt(${p.v})`,
    "print(p == q, r == s, r is s, [r] == [s])",
  ].join("\n");
}

const LANGS: Lang[] = ["java", "python"];
const jb = (b: boolean) => (b ? "true" : "false");
const pb = (b: boolean) => (b ? "True" : "False");

export const template: Template = {
  id: "tpl-boxed-default-eq",
  version: "1",
  nodeIds: ["oop.class.references-equality"],
  type: "output",
  subconcepts: ["default-equals-identity", "java-eq-vs-equals", "python-is-vs-eq"],
  languages: LANGS,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 6143);
    const difficulty = difficultyOf(seed);
    const cached = () => r.int(-128, 127);
    const uncached = () => r.int(128, 3000) * r.pick([1, -1]);
    const firstCached = r.chance(0.5);
    const p: P = { u: firstCached ? cached() : uncached(), w: firstCached ? uncached() : cached(), v: r.int(1, 99), ptEq: r.chance(0.5), plainEq: r.chance(0.5), dcEq: difficulty === "easy" ? true : r.chance(0.7) };
    const inC = (x: number) => x >= -128 && x <= 127;
    const J = (ab: boolean, cd: boolean, ceq: boolean, pq: boolean) => [ab, cd, ceq, pq].map(jb).join(" ");
    const Y = (pq: boolean, rs: boolean, ris: boolean, lst: boolean) => [pq, rs, ris, lst].map(pb).join(" ");
    const jTruth = J(inC(p.u), inC(p.w), true, p.ptEq);
    const yTruth = Y(p.plainEq, p.dcEq, false, p.dcEq);
    const cands: { tag: string; whyWrong: string; java?: string; python?: string }[] = [
      { tag: "java-boxed-equality", whyWrong: "Java: this output lets == compare the boxed values. == compares references; Integer.valueOf shares cached objects only for -128..127.", java: J(true, true, true, p.ptEq) },
      { tag: "java-eq-compares-content", whyWrong: "Java: this output treats every boxed == as false. Integer.valueOf returns the SAME cached object for values in -128..127, so == is true there.", java: J(false, false, true, p.ptEq) },
      { tag: "default-equals-content", whyWrong: "This output lets the default equality compare fields. Without its own equals()/__eq__, a class compares identity, so two separate objects are not equal.", java: J(inC(p.u), inC(p.w), true, true), python: Y(true, true, false, true) },
      { tag: "eq-identity-default", whyWrong: "This output ignores the equality the class defines. A class that overrides equals()/__eq__ (or a dataclass) compares its fields.", java: J(inC(p.u), inC(p.w), true, false), python: Y(false, false, false, false) },
      { tag: "python-is-vs-eq", whyWrong: "Python: this output treats `is` like ==. `is` tests whether both names refer to the same object.", python: Y(p.plainEq, p.dcEq, p.dcEq, p.dcEq) },
    ];
    const keep = (l: "java" | "python", truth: string) => new Set(cands.map((c) => c[l]).filter((t): t is string => !!t && t !== truth)).size;
    if (keep("java", jTruth) < 3 || keep("python", yTruth) < 3) return null;
    const code: Partial<Record<Lang, string>> = { java: java(p), python: python(p) };
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {
      java: tagLines(code.java!, [["(a == b)", "java-eq-vs-equals"], ["p.equals(q)", "default-equals-identity"]]),
      python: tagLines(code.python!, [["p == q", "default-equals-identity"], ["r is s", "python-is-vs-eq"]]),
    };
    return {
      params: p,
      stem: `Java: a, b = Integer.valueOf(${p.u}); c, d = Integer.valueOf(${p.w}); p, q = new Pt(${p.v}), where Pt ${p.ptEq ? "overrides equals to compare x" : "does not override equals"}; prints a == b, c == d, c.equals(d), p.equals(q). Python: Pt(${p.v}) twice from a class ${p.plainEq ? "that defines __eq__ comparing x" : "without __eq__"}, and DPt(${p.v}) twice from @dataclass${p.dcEq ? "" : "(eq=False)"}; prints p == q, r == s, r is s, [r] == [s]. What is printed?`,
      difficulty,
      watchedVars: ["a", "b", "c", "d"],
      code,
      lineTags,
      mutations: cands.map((c) => ({ tag: c.tag, whyWrong: c.whyWrong, code: Object.fromEntries([...(c.java ? [["java", literal("java", c.java)]] : []), ...(c.python ? [["python", literal("python", c.python)]] : [])]) })),
      explain: (answer, lang) => (lang === "java"
        ? `valueOf caches -128..127: ${p.u} is ${inC(p.u) ? "" : "not "}cached and ${p.w} is ${inC(p.w) ? "" : "not "}cached; equals compares values. Pt ${p.ptEq ? "compares x" : "inherits identity equals"}.`
        : `Pt ${p.plainEq ? "compares x" : "compares identity"} with ==; the dataclass ${p.dcEq ? "compares fields" : "(eq=False) compares identity"}; \`is\` is identity; list equality compares elements with ==.`) + ` Output: ${answer}`,
    };
  },
};
