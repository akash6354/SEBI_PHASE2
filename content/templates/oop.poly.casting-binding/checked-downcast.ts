/**
 * Output questions on checked downcasts. Java: `o instanceof Dog d` succeeds for a Dog or a subclass (Puppy);
 * otherwise no cast happens. C++: dynamic_cast<Dog*>(p) returns a valid pointer for a Dog or Puppy object and
 * nullptr otherwise (the base is polymorphic). For a list of animals the program prints D (downcast worked, then
 * calls bark()) or - (not a Dog). Wrong options print what each misreading predicts: only exact Dogs accepted,
 * every downcast succeeding, and the upcast of a Puppy treated as losing its Dog-ness.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { MEDIUM_SEEDS, cppProg, difficultyOf, javaProg, literal } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

const KINDS = ["Cat", "Dog", "Puppy", "Animal"] as const;
type K = (typeof KINDS)[number];
type P = { list: K[] };

function program(lang: Lang, p: P): string {
  if (lang === "java") {
    const extra = [
      '    static class Animal { String name() { return "a"; } }',
      '    static class Dog extends Animal { String bark() { return "woof"; } }',
      '    static class Puppy extends Dog { String bark() { return "yip"; } }',
      "    static class Cat extends Animal {}",
    ].join("\n");
    return javaProg([`Animal[] zoo = { ${p.list.map((k) => `new ${k}()`).join(", ")} };`, "StringBuilder out = new StringBuilder();", 'for (Animal o : zoo) { if (out.length() > 0) out.append(" "); if (o instanceof Dog) { Dog d = (Dog) o; out.append(d.bark()); } else out.append("-"); }', "System.out.println(out);"], extra);
  }
  const extra = [
    "struct Animal { virtual ~Animal() = default; };",
    'struct Dog : Animal { virtual std::string bark() const { return "woof"; } };',
    'struct Puppy : Dog { std::string bark() const override { return "yip"; } };',
    "struct Cat : Animal {};",
  ].join("\n");
  return cppProg([`std::vector<std::unique_ptr<Animal>> zoo;`, ...p.list.map((k) => `zoo.push_back(std::make_unique<${k}>());`), "std::string out;", 'for (auto &o : zoo) { if (!out.empty()) out += " "; if (Dog *d = dynamic_cast<Dog *>(o.get())) out += d->bark(); else out += "-"; }', "std::cout << out << std::endl;"], extra, "#include <iostream>\n#include <memory>\n#include <string>\n#include <vector>");
}

const LANGS: Lang[] = ["java", "cpp"];

export const template: Template = {
  id: "tpl-checked-downcast",
  version: "1",
  nodeIds: ["oop.poly.casting-binding"],
  type: "output",
  subconcepts: ["downcasting-classcastexception", "instanceof", "upcasting"],
  languages: LANGS,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 5501);
    const difficulty = difficultyOf(seed);
    const n = { easy: 3, medium: 4, hard: 5, exam_plus: 6 }[difficulty];
    const list = Array.from({ length: n }, () => r.pick(KINDS)) as K[];
    if (!list.includes("Puppy")) list[0] = "Puppy";
    if (!list.includes("Cat") && !list.includes("Animal")) list[n - 1] = "Cat";
    if (!list.includes("Dog")) list[r.int(1, n - 2)] = "Dog";
    const p: P = { list };
    const code: Partial<Record<Lang, string>> = { java: program("java", p), cpp: program("cpp", p) };
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {
      java: tagLines(code.java!, [["instanceof Dog", "instanceof"], ["(Dog) o", "downcasting-classcastexception"], ["Animal[] zoo", "upcasting"]]),
      cpp: tagLines(code.cpp!, [["dynamic_cast<Dog *>", "instanceof"], ["unique_ptr<Animal>", "upcasting"]]),
    };
    const say = (k: K, o: { exact?: boolean; all?: boolean; puppyLost?: boolean }) => {
      if (o.all) return k === "Puppy" ? "yip" : "woof";
      if (k === "Dog") return "woof";
      if (k === "Puppy") return o.exact || o.puppyLost ? "-" : "yip";
      return "-";
    };
    const line = (o: Parameters<typeof say>[1]) => list.map((k) => say(k, o)).join(" ");
    const lit = (t: string) => Object.fromEntries(LANGS.map((l) => [l, literal(l, t)]));
    return {
      params: p,
      stem: `Dog and Cat extend Animal; Puppy extends Dog and overrides bark() ("yip" instead of "woof"). For the animals ${list.join(", ")}, each held through an Animal reference/pointer, the program checks whether it is a Dog (Java instanceof, C++ dynamic_cast to Dog*) and if so prints its bark(), otherwise "-". What is printed?`,
      difficulty,
      watchedVars: ["o", "d"],
      code,
      lineTags,
      mutations: [
        { tag: "instanceof-exact-type", whyWrong: "This output accepts only objects whose class is exactly Dog. A Puppy is a Dog, so the check succeeds for it too.", code: lit(line({ exact: true })) },
        { tag: "downcast-unchecked", whyWrong: "This output lets every animal be treated as a Dog. The check fails for Cats and plain Animals; an unchecked cast would throw ClassCastException (Java) or be undefined (C++ static_cast).", code: lit(line({ all: true })) },
        { tag: "dynamic-dispatch-ignored", whyWrong: "This output gives the Puppy Dog's bark. After the downcast the call still dispatches on the object, so a Puppy says \"yip\".", code: lit(list.map((k) => (k === "Dog" || k === "Puppy" ? "woof" : "-")).join(" ")) },
      ],
      explain: (answer) => `The check succeeds for Dog and any subclass; bark() then runs the object's own version. Output: ${answer}`,
    };
  },
};
