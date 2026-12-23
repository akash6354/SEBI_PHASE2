/**
 * Output questions on passing arguments up a three-level constructor chain. C(x) passes x * 2 to B; B(y) passes
 * y + d to A; each constructor prints its name and parameter AFTER its base constructor returns, so A prints
 * first. Python chains explicitly with super().__init__(...) as the first statement. The answer comes from
 * execution; wrong options print what each misreading predicts: derived constructors printing first, the
 * argument transformations applied in the wrong direction, and (Java/C++) a missing explicit base call taken
 * to mean no base constructor at all.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg, literal } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type P = { x: number; d: number };

function program(lang: Lang, p: P): string {
  if (lang === "python") {
    return [
      "class A:",
      "    def __init__(self, z):",
      '        print("A" + str(z), end=" ")',
      "class B(A):",
      "    def __init__(self, y):",
      `        super().__init__(y + ${p.d})`,
      '        print("B" + str(y), end=" ")',
      "class C(B):",
      "    def __init__(self, x):",
      "        super().__init__(x * 2)",
      '        print("C" + str(x))',
      `C(${p.x})`,
    ].join("\n");
  }
  if (lang === "java") {
    const extra = [
      '    static class A { A(int z) { System.out.print("A" + z + " "); } }',
      `    static class B extends A { B(int y) { super(y + ${p.d}); System.out.print("B" + y + " "); } }`,
      '    static class C extends B { C(int x) { super(x * 2); System.out.println("C" + x); } }',
    ].join("\n");
    return javaProg([`new C(${p.x});`], extra);
  }
  const extra = [
    'struct A { explicit A(int z) { std::cout << "A" << z << " "; } };',
    `struct B : A { explicit B(int y) : A(y + ${p.d}) { std::cout << "B" << y << " "; } };`,
    'struct C : B { explicit C(int x) : B(x * 2) { std::cout << "C" << x << std::endl; } };',
  ].join("\n");
  return cppProg([`C c(${p.x});`], extra);
}

export const template: Template = {
  id: "tpl-args-up-chain",
  version: "1",
  nodeIds: ["oop.ctor.inheritance-order"],
  type: "output",
  subconcepts: ["base-ctor-first", "super-call-first-java"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 7027);
    const difficulty = difficultyOf(seed);
    const p: P = { x: r.int(2, 40), d: r.int(1, 9) * (difficulty === "easy" ? 1 : r.pick([1, -1])) };
    const { x, d } = p;
    const y = x * 2, z = y + d;
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p);
      lineTags[l] = tagLines(code[l]!, [["super(x * 2)", "super-call-first-java"], ["super().__init__(x * 2)", "super-call-first-java"], [": B(x * 2)", "base-ctor-first"]]);
    }
    const lit = (t: string) => Object.fromEntries(LANGS3.map((l) => [l, literal(l, t)]));
    return {
      params: p,
      stem: `C(x) passes x * 2 to B's constructor; B(y) passes y ${d >= 0 ? "+" : "-"} ${Math.abs(d)} to A's; each constructor prints its letter and parameter after its base constructor has run. What does creating C(${x}) print?`,
      difficulty,
      watchedVars: ["x", "y", "z"],
      code,
      lineTags,
      mutations: [
        { tag: "ctor-order-derived-first", whyWrong: "This output prints C first. Each constructor's body runs only after its base constructor returns, so the chain prints A, then B, then C.", code: lit(`C${x} B${y} A${z}`) },
        { tag: "ctor-args-direction", whyWrong: `This output applies the transformations from the top down (A gets x, and so on). C's argument ${x} is transformed on the way UP: B gets ${y}, A gets ${z}.`, code: lit(`A${x} B${x + d} C${(x + d) * 2}`) },
        { tag: "java-implicit-super-missed", whyWrong: "This output leaves A's line out, as if A's constructor did not run. Every constructor runs its base constructor first (explicitly here), so all three print.", code: lit(`B${y} C${x}`) },
      ],
      explain: (answer) => `C(${x}) calls B(${y}), which calls A(${z}); A prints first, then B, then C. Output: ${answer}`,
    };
  },
};
