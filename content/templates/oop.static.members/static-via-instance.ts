/**
 * Output questions on updating a class-level counter through an instance. Java/C++: a.count++ on a static field
 * changes the ONE shared variable, whatever object it is written through. Python: a.count += 1 reads the class
 * attribute and then creates an INSTANCE attribute on a, which hides the class one from then on; C.count += k
 * changes the class attribute (seen by every object without its own). The program prints a's, b's and the class's
 * count. Wrong options print what each misreading predicts.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg, literal } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type P = { s: number; x: number; y: number; z: number };

function program(lang: Lang, p: P): string {
  if (lang === "python") {
    return ["class C:", `    count = ${p.s}`, "a, b = C(), C()", `a.count += ${p.x}`, `C.count += ${p.y}`, `b.count += ${p.z}`, "print(a.count, b.count, C.count)"].join("\n");
  }
  if (lang === "java") {
    return javaProg(["C a = new C(), b = new C();", `a.count += ${p.x};`, `C.count += ${p.y};`, `b.count += ${p.z};`, 'System.out.println(a.count + " " + b.count + " " + C.count);'], `    static class C { static int count = ${p.s}; }`);
  }
  return cppProg(["C a, b;", `a.count += ${p.x};`, `C::count += ${p.y};`, `b.count += ${p.z};`, 'std::cout << a.count << " " << b.count << " " << C::count << std::endl;'], `struct C { static int count; };\nint C::count = ${p.s};`);
}

export const template: Template = {
  id: "tpl-static-via-instance",
  version: "1",
  nodeIds: ["oop.static.members"],
  type: "output",
  subconcepts: ["static-shared-counter", "static-access-via-instance"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 4637);
    const difficulty = difficultyOf(seed);
    const p: P = { s: difficulty === "easy" ? 0 : r.int(1, 9), x: r.int(1, 9), y: r.int(10, 50), z: r.int(100, 300) };
    const { s, x, y, z } = p;
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p);
      lineTags[l] = tagLines(code[l]!, [[`a.count += ${x}`, "static-access-via-instance"], [`count = ${s}`, "static-shared-counter"], ["static int count", "static-shared-counter"]]);
    }
    const shared = s + x + y + z;
    // Python truth: a gets its own s + x; C.count = s + y; b reads s + y and gets its own s + y + z.
    const cj = (t: string) => ({ cpp: literal("cpp", t), java: literal("java", t) });
    const py = (t: string) => ({ python: literal("python", t) });
    return {
      params: p,
      stem: `A class C has a class-level (static) count = ${s}. With two objects a and b: a.count += ${x}; C.count += ${y}; b.count += ${z}; then a.count, b.count and C.count are printed. What is printed?`,
      difficulty,
      watchedVars: ["a.count", "b.count", "C.count"],
      code,
      lineTags,
      mutations: [
        { tag: "static-vs-instance", whyWrong: "This output gives every object its own count from the start. A class-level count is one shared value; Java/C++ write to it even through an object, and Python objects read it until they get their own.", code: { ...cj(`${s + x} ${s + z} ${s + y}`), ...py(`${s + x} ${s + z} ${s + y}`) } },
        { tag: "static-write-via-object-ignored", whyWrong: "This output ignores the updates written through a and b. In Java/C++ a.count names the static field itself, so those writes change the shared count.", code: cj(`${s + y} ${s + y} ${s + y}`) },
        { tag: "python-attr-rule-in-java", whyWrong: "This output applies Python's rule (writing through an object creates the object's own attribute) to a static field. In Java/C++ there is only the one static count.", code: cj(`${s + x} ${s + y + z} ${s + y}`) },
        { tag: "static-shadow-by-instance", whyWrong: "Python: this output treats a.count += ... as updating the class attribute. It creates an attribute on the object instead, which hides the class's count for that object from then on.", code: py(`${shared} ${shared} ${shared}`) },
        { tag: "instance-assign-changes-class", whyWrong: "Python: this output lets b.count += ... change C.count. Assigning through an instance stores the result on that instance; the class attribute stays as it was.", code: py(`${s + x} ${s + y + z} ${s + y + z}`) },
      ],
      explain: (answer, lang) => (lang === "python"
        ? `a.count += ${x} gives a its own count ${s + x}; C.count becomes ${s + y}; b.count += ${z} reads ${s + y} and gives b its own ${s + y + z}.`
        : `All three updates go to the one static count: ${s} + ${x} + ${y} + ${z} = ${shared}.`) + ` Output: ${answer}`,
    };
  },
};
