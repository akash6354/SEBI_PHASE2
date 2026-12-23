/**
 * Output questions on the VALUE an increment expression yields and the variable's final value. C++/Java: a =
 * i++ * k (old value), b = ++i + k (new value), c = i-- (old value); each statement modifies i once, so all is
 * well defined. Python has no ++/-- operators: ++i is +(+i) (just i) and --i is -(-i), so i changes only through
 * i += 1. Wrong options print what each misreading predicts: post and pre swapped, the side effect lost (i not
 * changed), and (Python) ++ treated as a real increment.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg, literal } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type P = { i: number; k: number };

function program(lang: Lang, p: P): string {
  if (lang === "python") {
    return [`i, k = ${p.i}, ${p.k}`, "a = ++i * k", "b = --i + k", "i += 1", "c = i", "print(a, b, c, i)"].join("\n");
  }
  const body = [`int i = ${p.i}, k = ${p.k};`, "int a = i++ * k;", "int b = ++i + k;", "int c = i--;"];
  return lang === "java" ? javaProg([...body, 'System.out.println(a + " " + b + " " + c + " " + i);']) : cppProg([...body, 'std::cout << a << " " << b << " " << c << " " << i << std::endl;']);
}

export const template: Template = {
  id: "tpl-incdec-values",
  version: "1",
  nodeIds: ["lang.incdec.pre-post"],
  type: "output",
  subconcepts: ["pre-increment-value", "post-increment-value", "incdec-in-expression", "python-no-increment"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 1741);
    const difficulty = difficultyOf(seed);
    const p: P = { i: r.int(2, 9) * (difficulty === "easy" ? 1 : r.pick([1, -1])), k: r.int(2, 6) };
    const { i, k } = p;
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p);
      lineTags[l] = tagLines(code[l]!, [["i++ * k", "post-increment-value"], ["++i + k", "pre-increment-value"], ["i--", "incdec-in-expression"], ["++i * k", "python-no-increment"]]);
    }
    // C++/Java truth: a = i*k (i -> i+1), b = (i+2)+k (i -> i+2), c = i+2 (i -> i+1). Python: a = i*k, b = i+k, c = i+1.
    const cj = (t: string) => ({ cpp: literal("cpp", t), java: literal("java", t) });
    const py = (t: string) => ({ python: literal("python", t) });
    return {
      params: p,
      stem: `i = ${i}, k = ${k}. C++/Java: a = i++ * k; b = ++i + k; c = i--;  Python: a = ++i * k; b = --i + k; i += 1; c = i. The program prints a, b, c and the final i. What is printed?`,
      difficulty,
      watchedVars: ["i", "a", "b", "c"],
      code,
      lineTags,
      mutations: [
        { tag: "pre-vs-post-increment", whyWrong: "This output swaps the two forms: i++ yields the OLD value (then adds 1), ++i adds 1 first and yields the NEW value.", code: cj(`${(i + 1) * k} ${i + 1 + k} ${i + 1} ${i + 1}`) },
        { tag: "incdec-side-effect-lost", whyWrong: "This output never changes i inside the expressions. i++, ++i and i-- update i even when they are part of a larger expression.", code: cj(`${i * k} ${i + k} ${i} ${i}`) },
        { tag: "postfix-returns-new", whyWrong: `This output lets c = i-- take the decremented value. Postfix i-- yields the value BEFORE the decrement (${i + 2}).`, code: cj(`${i * k} ${i + 2 + k} ${i + 1} ${i + 1}`) },
        { tag: "incdec-python-exists", whyWrong: "This output treats ++i and --i as increments. Python has no such operators: ++i is +(+i), so i only changes at i += 1.", code: py(`${(i + 1) * k} ${i + k} ${i + 1} ${i + 1}`) },
        { tag: "python-plusplus-syntax-error", whyWrong: "This output expects a syntax error. ++i is legal Python: two unary plus signs, which leave i unchanged.", code: py("SyntaxError: invalid syntax") },
        { tag: "double-negation-misread", whyWrong: `This output reads --i as -i. It is -(-i), which is i itself (${i}).`, code: py(`${i * k} ${-i + k} ${i + 1} ${i + 1}`) },
      ],
      explain: (answer, lang) => (lang === "python"
        ? `++i is +(+i) = ${i} and --i is -(-i) = ${i}, so a = ${i * k}, b = ${i + k}; only i += 1 changes i, to ${i + 1}.`
        : `a = ${i}·${k} (i++ yields ${i}, i becomes ${i + 1}); ++i makes i ${i + 2}, so b = ${i + 2 + k}; c = i-- yields ${i + 2} and i ends at ${i + 1}.`) + ` Output: ${answer}`,
    };
  },
};
