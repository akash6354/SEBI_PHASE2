/**
 * Output questions on final / const references to mutable objects. A final (Java) / const-pointer (C++ int
 * *const) / "constant by convention" (Python) name cannot be re-pointed, but the object it refers to can still
 * change. The program appends to the list through the final name and through an alias, and prints sizes and
 * a summed element. The answer comes from execution; wrong options print what each misreading predicts:
 * final making the object immutable (changes rejected or lost), the alias holding a copy, and the C++ const
 * pointer read as a pointer-to-const.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg, literal } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type P = { xs: number[]; add: number; set: number; idx: number };

function program(lang: Lang, v: P): string {
  if (lang === "python") {
    return [
      "from typing import Final",
      `ITEMS: Final = [${v.xs.join(", ")}]`,
      "alias = ITEMS",
      `ITEMS.append(${v.add})`,
      `alias[${v.idx}] = ${v.set}`,
      "print(len(ITEMS), sum(ITEMS), ITEMS is alias)",
    ].join("\n");
  }
  if (lang === "java") {
    return javaProg([
      `final List<Integer> items = new ArrayList<>(List.of(${v.xs.join(", ")}));`,
      "List<Integer> alias = items;",
      `items.add(${v.add});`,
      `alias.set(${v.idx}, ${v.set});`,
      "int sum = 0;",
      "for (int x : items) sum += x;",
      'System.out.println(items.size() + " " + sum + " " + (items == alias));',
    ], "", "import java.util.ArrayList;\nimport java.util.List;");
  }
  return cppProg([
    `int data[] = {${v.xs.join(", ")}, 0};`,
    "int *const p = data;",
    "int *alias = p;",
    `p[${v.xs.length}] = ${v.add};`,
    `alias[${v.idx}] = ${v.set};`,
    "int sum = 0;",
    "for (int x : data) sum += x;",
    'std::cout << sizeof(data) / sizeof(data[0]) << " " << sum << " " << std::boolalpha << (p == alias) << std::endl;',
  ]);
}

export const template: Template = {
  id: "tpl-final-ref",
  version: "1",
  nodeIds: ["oop.static.final-const"],
  type: "output",
  subconcepts: ["final-variable", "final-reference-mutable-object", "const-pointer-vs-pointer-to-const"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 2083);
    const difficulty = difficultyOf(seed);
    const n = { easy: 3, medium: 3, hard: 4, exam_plus: 5 }[difficulty];
    const xs = Array.from({ length: n }, () => r.int(1, 20));
    const idx = r.int(0, n - 1);
    const v: P = { xs, add: r.int(21, 40), set: r.int(41, 60), idx };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, v);
      lineTags[l] = tagLines(code[l]!, [["final List", "final-variable"], ["Final =", "final-variable"], ["int *const p", "const-pointer-vs-pointer-to-const"], [".add(", "final-reference-mutable-object"], [".append(", "final-reference-mutable-object"]]);
    }
    const base = xs.reduce((a, b) => a + b, 0);
    const len = n + 1;
    const full = base - xs[idx] + v.set + v.add;
    const b = (l: Lang, x: boolean) => (l === "python" ? (x ? "True" : "False") : x ? "true" : "false");
    const per = (f: (l: Lang) => string | null) => Object.fromEntries(LANGS3.flatMap((l) => { const t = f(l); return t === null ? [] : [[l, literal(l, t)]]; }));
    return {
      params: v,
      stem: `A list/array starts as [${xs.join(", ")}] and is held by a name that cannot be re-pointed (Java final, Python Final, C++ int *const p over an array with one spare slot). ${v.add} is added at the end through that name and element ${idx} is set to ${v.set} through an alias. The program prints the length, the sum, and whether the two names refer to the same object. What is printed?`,
      difficulty,
      watchedVars: ["items", "alias"],
      code,
      lineTags,
      mutations: [
        { tag: "final-means-immutable", whyWrong: "This output treats final/const as freezing the object, so neither change happens. It only stops the NAME from being re-pointed; the object it refers to stays mutable.", code: per((l) => `${l === "cpp" ? len : n} ${l === "cpp" ? base : base} ${b(l, true)}`) },
        { tag: "aliasing-vs-copy", whyWrong: `This output treats the alias as a copy, so setting element ${idx} through it is lost. Both names refer to the same object.`, code: per((l) => `${len} ${base + v.add} ${b(l, false)}`) },
        { tag: "const-pointer-confused", whyWrong: "C++: this output reads int *const p as a pointer to const ints, so the write through p is refused. int *const p is a const pointer to MODIFIABLE ints; const int *p would protect the ints.", code: per((l) => (l === "cpp" ? `${len} ${base - xs[idx] + v.set} true` : null)) },
        { tag: "final-blocks-mutator", whyWrong: "This output lets the change through the alias happen but not the one through the final/const name. The restriction is on re-assigning the name, not on calling methods or writing elements through it.", code: per((l) => (l === "cpp" ? null : `${n} ${base - xs[idx] + v.set} ${b(l, true)}`)) },
      ],
      explain: (answer) => `Both names refer to one object, and final/const on the name does not freeze it: after both changes it holds ${len} elements summing to ${full}. Output: ${answer}`,
    };
  },
};
