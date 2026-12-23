/**
 * Output questions on type tests across a hierarchy with interfaces (Java instanceof, Python isinstance).
 * Animal is the base class; Bird extends Animal and implements Flyer; Duck extends Bird and implements
 * Swimmer as well (two interfaces in all: one inherited, one direct); Fish extends Animal and implements
 * Swimmer. Several (object, type) checks are printed as T/F.
 * The answer comes from execution; wrong options print what each misreading predicts: only the exact class
 * matches, interfaces are not inherited by subclasses, the is-a direction reversed, only one interface per class.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { MEDIUM_SEEDS, difficultyOf, javaProg, literal } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

const CLASSES = ["Animal", "Bird", "Duck", "Fish"] as const;
const TYPES = ["Animal", "Bird", "Duck", "Fish", "Flyer", "Swimmer"] as const;
type C = (typeof CLASSES)[number];
type T = (typeof TYPES)[number];
const PARENT: Record<C, C | null> = { Animal: null, Bird: "Animal", Duck: "Bird", Fish: "Animal" };
const DIRECT: Record<C, T[]> = { Animal: [], Bird: ["Flyer"], Duck: ["Swimmer"], Fish: ["Swimmer"] };

type Model = { exact?: boolean; noInheritIface?: boolean; reversed?: boolean; oneIface?: boolean };
function isA(c: C, t: T, m: Model): boolean {
  if (m.exact) return c === t;
  if (m.reversed) { // "t is-a c": the type is a subclass of the object's class
    if (t === "Flyer" || t === "Swimmer") return false;
    for (let x: C | null = t as C; x; x = PARENT[x]) if (x === c) return true;
    return false;
  }
  let first = true;
  for (let x: C | null = c; x; x = PARENT[x]) {
    if (x === t) return true;
    const ifaces = m.oneIface && x === "Duck" ? [] : DIRECT[x];
    if ((first || !m.noInheritIface) && ifaces.includes(t)) return true;
    first = false;
  }
  return false;
}

function java(checks: [C, T][]): string {
  const extra = [
    "    interface Flyer {}",
    "    interface Swimmer {}",
    "    static class Animal {}",
    "    static class Bird extends Animal implements Flyer {}",
    "    static class Duck extends Bird implements Swimmer {}",
    "    static class Fish extends Animal implements Swimmer {}",
  ].join("\n");
  return javaProg([
    "StringBuilder sb = new StringBuilder();",
    ...checks.map(([c, t], i) => `Object o${i} = new ${c}(); sb.append(o${i} instanceof ${t} ? "T" : "F");`),
    "System.out.println(sb);",
  ], extra);
}

function python(checks: [C, T][]): string {
  return [
    "class Flyer: pass",
    "class Swimmer: pass",
    "class Animal: pass",
    "class Bird(Animal, Flyer): pass",
    "class Duck(Bird, Swimmer): pass",
    "class Fish(Animal, Swimmer): pass",
    "",
    `checks = [${checks.map(([c, t]) => `(${c}(), ${t})`).join(", ")}]`,
    'print("".join("T" if isinstance(o, t) else "F" for o, t in checks))',
  ].join("\n");
}

const LANGS: Lang[] = ["java", "python"];

export const template: Template = {
  id: "tpl-is-a-checks",
  version: "1",
  nodeIds: ["oop.abstraction.interfaces"],
  type: "output",
  subconcepts: ["java-interface", "multiple-interfaces"],
  languages: LANGS,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 2207);
    const difficulty = difficultyOf(seed);
    const n = { easy: 4, medium: 5, hard: 6, exam_plus: 6 }[difficulty];
    // four checks that separate every misreading (inherited interface, direct interface, superclass, reversed
    // direction), plus random extra ones
    const forced: [C, T][] = [["Duck", "Flyer"], ["Duck", "Swimmer"], ["Duck", "Animal"], ["Bird", "Duck"]];
    const pairs: [C, T][] = [];
    for (const c of CLASSES) for (const t of TYPES) if (c !== t && !forced.some(([fc, ft]) => fc === c && ft === t)) pairs.push([c, t]);
    const checks = r.shuffle([...forced, ...r.shuffle(pairs).slice(0, n - 4)]);
    const code: Partial<Record<Lang, string>> = { java: java(checks), python: python(checks) };
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {
      java: tagLines(code.java!, [["implements Swimmer", "multiple-interfaces"], ["interface Flyer", "java-interface"]]),
      python: tagLines(code.python!, [["class Duck(Bird, Swimmer)", "multiple-interfaces"], ["isinstance", "java-interface"]]),
    };
    const model = (m: Model) => checks.map(([c, t]) => (isA(c, t, m) ? "T" : "F")).join("");
    const lit = (m: Model) => Object.fromEntries(LANGS.map((l) => [l, literal(l, model(m))]));
    return {
      params: { checks },
      stem: `Bird extends Animal and implements Flyer; Duck extends Bird and also implements Swimmer; Fish extends Animal and implements Swimmer. For each check ${checks.map(([c, t]) => `(new ${c}() is-a ${t})`).join(", ")}, the program prints T or F. What is printed?`,
      difficulty,
      watchedVars: ["o", "t"],
      code,
      lineTags,
      mutations: [
        { tag: "instanceof-exact-type", whyWrong: "This output says T only for the object's own class. instanceof / isinstance also accept every superclass and every interface the class or its ancestors implement.", code: lit({ exact: true }) },
        { tag: "interface-not-inherited", whyWrong: "This output drops the interfaces a class gets from its superclass. Duck inherits Flyer from Bird.", code: lit({ noInheritIface: true }) },
        { tag: "is-a-direction", whyWrong: "This output reads the check the wrong way round, as 'the type is a kind of the object's class'. A Duck is-a Bird, not the other way.", code: lit({ reversed: true }) },
        { tag: "interface-single-only", whyWrong: "This output lets Duck have only one interface. A class can implement several interfaces, and keeps those inherited from its superclass.", code: lit({ oneIface: true }) },
      ],
      explain: (answer) => `A check is true when the type is the object's class, any superclass, or any interface implemented anywhere up the chain (Duck: Duck, Bird, Animal, Flyer, Swimmer). Output: ${answer}`,
    };
  },
};
