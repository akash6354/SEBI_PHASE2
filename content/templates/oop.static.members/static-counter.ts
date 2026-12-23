/**
 * Output questions on a static (class-level) counter. count starts at s; every constructor call increments
 * it and stores the new value as the object's own id; a static method peek() returns count and is also
 * called through an instance. Python uses a class attribute updated as T.count += 1.
 * The answer comes from execution; wrong options print what each misreading predicts: a per-object count,
 * the static initialiser re-running for each object, peek() reading the instance it is called through.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg, literal } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type P = { s: number; n: number; who: number };

function program(lang: Lang, v: P): string {
  const names = Array.from({ length: v.n }, (_, i) => `o${i}`);
  if (lang === "python") {
    return [
      "class T:",
      `    count = ${v.s}`,
      "    def __init__(self):",
      "        T.count += 1",
      "        self.id = T.count",
      "    @staticmethod",
      "    def peek():",
      "        return T.count",
      "",
      `${names.join(", ")} = ${names.map(() => "T()").join(", ")}`,
      `print(${names.map((o) => `${o}.id`).join(", ")}, T.count, o${v.who}.peek())`,
    ].join("\n");
  }
  if (lang === "java") {
    const extra = ["    static class T {", `        static int count = ${v.s};`, "        int id;", "        T() { count++; id = count; }", "        static int peek() { return count; }", "    }"].join("\n");
    return javaProg([
      `T ${names.map((o) => `${o} = new T()`).join(", ")};`,
      `System.out.println(${names.map((o) => `${o}.id`).join(' + " " + ')} + " " + T.count + " " + o${v.who}.peek());`,
    ], extra);
  }
  const extra = ["struct T {", "    static int count;", "    int id;", "    T() { id = ++count; }", "    static int peek() { return count; }", "};", `int T::count = ${v.s};`].join("\n");
  return cppProg([
    `T ${names.join(", ")};`,
    `std::cout << ${names.map((o) => `${o}.id`).join(' << " " << ')} << " " << T::count << " " << o${v.who}.peek() << std::endl;`,
  ], extra);
}

export const template: Template = {
  id: "tpl-static-counter",
  version: "1",
  nodeIds: ["oop.static.members"],
  type: "output",
  subconcepts: ["static-shared-counter", "static-access-via-instance", "static-init-once"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 7717);
    const difficulty = difficultyOf(seed);
    const n = { easy: 2, medium: 3, hard: 3, exam_plus: 4 }[difficulty];
    const v: P = { s: r.int(0, 20) * (difficulty === "easy" ? 0 : 1), n, who: r.int(0, n - 2) }; // not the last object, whose id equals the final count
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, v);
      lineTags[l] = tagLines(code[l]!, [["count++", "static-shared-counter"], ["++count", "static-shared-counter"], ["T.count += 1", "static-shared-counter"], ["peek()", "static-access-via-instance"], [`count = ${v.s}`, "static-init-once"]]);
    }
    const ids = Array.from({ length: n }, (_, i) => v.s + i + 1);
    const total = v.s + n;
    const lit = (t: string) => Object.fromEntries(LANGS3.map((l) => [l, literal(l, t)]));
    return {
      params: v,
      stem: `T has a static count starting at ${v.s}; each constructor adds 1 to count and stores the new value as the object's id. ${n} objects are created; the program prints each id, T.count, and peek() (which returns count) called via object o${v.who}. What is printed?`,
      difficulty,
      watchedVars: ["count", "id"],
      code,
      lineTags,
      mutations: [
        { tag: "static-vs-instance", whyWrong: `This output gives each object its own count. A static field is shared by the class, so every constructor adds to the same counter and the last id is ${total}.`, code: lit([...ids.map(() => v.s + 1), v.s, v.s].join(" ")) },
        { tag: "static-init-repeated", whyWrong: `This output resets count to ${v.s} for every object. The static initialiser runs once, when the class is set up.`, code: lit([...ids.map(() => v.s + 1), v.s + 1, v.s + 1].join(" ")) },
        { tag: "static-method-uses-instance", whyWrong: `This output makes o${v.who}.peek() return that object's id. A static method has no this/self; calling it through an object still reads the shared count, ${total}.`, code: lit([...ids, total, ids[v.who]].join(" ")) },
      ],
      explain: (answer) => `count is shared: it goes ${ids.join(", ")}, so the ids are ${ids.join(", ")} and count ends at ${total}. A static method called through an object ignores the object. Output: ${answer}`,
    };
  },
};
