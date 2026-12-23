/**
 * Output questions on block scope per language.
 *   C++: a variable declared in an inner block shadows the outer one and disappears at the closing brace; a
 *   for-loop variable exists only inside the loop.
 *   Java: a local may not be redeclared in an inner block, but a local may shadow a FIELD (this.x still reaches it).
 *   Python: blocks do not create scope — a variable assigned inside if/for is still there afterwards, and the
 *   for-loop variable keeps its last value; a comprehension's variable does not leak.
 * The answer comes from execution; wrong options print what each misreading predicts.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg, literal } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type P = { x: number; y: number; n: number };

function program(lang: Lang, p: P): string {
  if (lang === "python") {
    return [
      `x = ${p.x}`,
      "if x > 0:",
      `    x = ${p.y}`,
      "    inner = x * 2",
      `for i in range(${p.n}):`,
      "    pass",
      `squares = [k * k for k in range(${p.n})]`,
      'print(x, inner, i, "k" in dir())',
    ].join("\n");
  }
  if (lang === "java") {
    return javaProg([
      "new Main().run();",
    ], [
      `    int x = ${p.x};`,
      "    void run() {",
      `        int x = ${p.y};`,
      "        int inner;",
      "        { inner = x * 2; }",
      "        int last = -1;",
      `        for (int i = 0; i < ${p.n}; i++) last = i;`,
      '        System.out.println(x + " " + this.x + " " + inner + " " + last);',
      "    }",
    ].join("\n"));
  }
  return cppProg([
    `int x = ${p.x};`,
    "int inner = 0;",
    `{ int x = ${p.y}; inner = x * 2; }`,
    "int last = -1;",
    `for (int i = 0; i < ${p.n}; i++) last = i;`,
    'std::cout << x << " " << inner << " " << last << std::endl;',
  ]);
}

export const template: Template = {
  id: "tpl-block-scope",
  version: "1",
  nodeIds: ["lang.scope.local-global-shadow"],
  type: "output",
  subconcepts: ["block-scope", "shadowing", "java-no-shadow-local"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 3881);
    const difficulty = difficultyOf(seed);
    const p: P = { x: r.int(1, 20), y: r.int(21, 60), n: r.int(2, { easy: 4, medium: 6, hard: 8, exam_plus: 9 }[difficulty]) };
    const { x, y, n } = p;
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p);
      lineTags[l] = tagLines(code[l]!, [[`{ int x = ${y}`, "shadowing"], [`int x = ${y};`, "shadowing"], ["this.x", "java-no-shadow-local"], ["inner = x * 2", "block-scope"]]);
    }
    const per = (cpp: string | null, java: string | null, python: string | null) => Object.fromEntries([...(cpp ? [["cpp", literal("cpp", cpp)]] : []), ...(java ? [["java", literal("java", java)]] : []), ...(python ? [["python", literal("python", python)]] : [])]);
    return {
      params: p,
      stem: `C++: x = ${x}; an inner block declares its own x = ${y} and sets inner = x * 2; a for loop over i < ${n} records last = i; prints x, inner, last. Java: a field x = ${x} and a local x = ${y} in run(); prints the local x, this.x, inner and last. Python: x = ${x}; an if block sets x = ${y} and inner = x * 2; for i in range(${n}); a list comprehension over k; prints x, inner, i, and whether k exists. What is printed?`,
      difficulty,
      watchedVars: ["x", "inner"],
      code,
      lineTags,
      mutations: [
        { tag: "shadow-overwrites-outer", whyWrong: `This output lets the inner declaration replace the outer x. A shadowing variable is a separate variable: C++'s outer x and Java's field keep ${x}.`, code: per(`${y} ${2 * y} ${n - 1}`, `${y} ${y} ${2 * y} ${n - 1}`, null) },
        { tag: "inner-sees-outer", whyWrong: `This output computes inner from the OUTER x. Inside the block (or method) the nearer declaration of x, ${y}, is the one in scope.`, code: per(`${x} ${2 * x} ${n - 1}`, `${y} ${x} ${2 * x} ${n - 1}`, null) },
        { tag: "loop-final-value", whyWrong: `This output takes the loop variable as ${n}, the value that stopped the loop. The last value assigned inside the body is ${n - 1}.`, code: per(`${x} ${2 * y} ${n}`, `${y} ${x} ${2 * y} ${n}`, `${y} ${2 * y} ${n} False`) },
        { tag: "python-block-scope-assumed", whyWrong: `Python: this output treats the if block as a scope, so x goes back to ${x}. Python has only function (and module) scope: assignments inside if/for change the same x.`, code: per(null, null, `${x} ${2 * y} ${n - 1} False`) },
        { tag: "comprehension-leaks", whyWrong: "Python: this output lets the comprehension's k leak out. In Python 3 a list comprehension has its own scope, so k is not defined afterwards.", code: per(null, null, `${y} ${2 * y} ${n - 1} True`) },
      ],
      explain: (answer, lang) => (lang === "python"
        ? `Python blocks are not scopes: x becomes ${y}, inner exists after the if, and i keeps its last value ${n - 1}; the comprehension variable k stays inside the comprehension.`
        : lang === "java"
          ? `The local x (${y}) shadows the field; this.x is still ${x}. inner = ${2 * y}; last = ${n - 1}.`
          : `The inner x (${y}) exists only inside its braces, so the outer x is still ${x}; inner = ${2 * y}; last = ${n - 1}.`) + ` Output: ${answer}`,
    };
  },
};
