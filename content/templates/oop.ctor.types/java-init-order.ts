/**
 * Output questions (Java) on object initialisation order with constructor chaining. Box has a field initialiser
 * and an instance initialiser block (both log), a no-arg constructor that delegates with this(v), and Box(int)
 * that logs. new Box() runs: field initialiser and block (in textual order, ONCE), then Box(int)'s body, then the
 * rest of Box()'s body. The answer comes from execution; wrong options print what each misreading predicts:
 * constructor bodies before the initialisers, the initialisers run once per constructor in the chain, and the
 * delegating constructor's body run before the one it calls.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { MEDIUM_SEEDS, difficultyOf, javaProg, literal } from "@/lib/templates/kit";

type P = { v: number; fieldFirst: boolean; tagF: string; tagB: string };

function program(p: P): string {
  const field = `        int x = log("${p.tagF}", ${p.v});`;
  const block = `        { log("${p.tagB}", x); }`;
  const extra = [
    "    static StringBuilder out = new StringBuilder();",
    "    static int log(String s, int val) { out.append(s).append(val).append(' '); return val; }",
    "    static class Box {",
    ...(p.fieldFirst ? [field, block] : [block.replace(", x)", ", 0)"), field]),
    `        Box() { this(${p.v * 2}); log("noarg", x); }`,
    '        Box(int n) { log("int", n); x += n; }',
    "    }",
  ].join("\n");
  return javaProg(["Box b = new Box();", 'System.out.println(out.toString().trim() + " | x=" + b.x);'], extra);
}

export const template: Template = {
  id: "tpl-java-init-order",
  version: "1",
  nodeIds: ["oop.ctor.types"],
  type: "output",
  subconcepts: ["default-constructor", "parameterized-constructor", "member-init-order"],
  languages: ["java"],
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 2851);
    const difficulty = difficultyOf(seed);
    const p: P = { v: r.int(2, 30), fieldFirst: difficulty === "easy" ? true : r.chance(0.5), tagF: r.pick(["f", "fld", "init"]), tagB: r.pick(["b", "blk", "block"]) };
    const code = { java: program(p) };
    const lineTags = { java: tagLines(code.java, [["int x = log", "member-init-order"], ["Box() { this(", "default-constructor"], ["Box(int n)", "parameterized-constructor"]]) };
    const v = p.v, n = v * 2;
    const F = `${p.tagF}${v}`, Bk = `${p.tagB}${p.fieldFirst ? v : 0}`;
    const inits = p.fieldFirst ? [F, Bk] : [Bk, F];
    const xEnd = v + n;
    const line = (parts: string[], x: number) => `${parts.join(" ")} | x=${x}`;
    const lit = (t: string) => ({ java: literal("java", t) });
    return {
      params: p,
      stem: `Java: Box has ${p.fieldFirst ? "a field int x = log(...) followed by an instance initialiser block" : "an instance initialiser block followed by a field int x = log(...)"} (each logs a tag and a value). Box() calls this(${n}) and then logs "noarg" with x; Box(int n) logs "int" with n and adds n to x. What does new Box() print, followed by the final x?`,
      difficulty,
      watchedVars: ["x", "out"],
      code,
      lineTags,
      mutations: [
        { tag: "java-init-after-ctor", whyWrong: "This output runs the constructor bodies before the field initialiser and the block. Initialisers run first (right after the superclass constructor), then the constructor body.", code: lit(line([`int${n}`, `noarg${n}`, ...inits], v)) },
        { tag: "init-runs-per-ctor", whyWrong: "This output runs the initialisers twice, once per constructor in the this(...) chain. They run once per object, in the constructor that does NOT start with this(...).", code: lit(line([...inits, `int${n}`, ...inits, `noarg${v}`], v)) },
        { tag: "ctor-chain-auto", whyWrong: "This output runs Box()'s own body before the constructor it delegates to. this(...) must be the first statement, so Box(int) finishes before the rest of Box() runs.", code: lit(line([...inits, `noarg${v}`, `int${n}`], xEnd)) },
      ],
      explain: (answer) => `new Box() → this(${n}) → (initialisers in textual order) → Box(int) body (x becomes ${xEnd}) → back in Box(). Output: ${answer}`,
    };
  },
};
