/**
 * Output questions (Python abc) on which classes can be instantiated. Base(ABC) declares two abstract
 * methods; Full implements both; Part implements one; Sub(Part) implements the other. Each class is tried in
 * turn: creating an object of a class with any abstract method left raises TypeError AT CREATION.
 * The answer comes from execution; wrong options print what each misreading predicts: the abstract base
 * itself instantiable, a partial subclass treated as concrete, a completing grandchild still treated as
 * abstract, and every creation succeeding with the error deferred to the call.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { MEDIUM_SEEDS, difficultyOf, literal } from "@/lib/templates/kit";

type P = { order: string[]; m1: string; m2: string; v: number };

function program(p: P): string {
  return [
    "from abc import ABC, abstractmethod",
    "",
    "class Base(ABC):",
    "    @abstractmethod",
    `    def ${p.m1}(self): ...`,
    "    @abstractmethod",
    `    def ${p.m2}(self): ...`,
    "",
    "class Full(Base):",
    `    def ${p.m1}(self): return ${p.v}`,
    `    def ${p.m2}(self): return ${p.v + 1}`,
    "",
    "class Part(Base):",
    `    def ${p.m1}(self): return ${p.v * 2}`,
    "",
    "class Sub(Part):",
    `    def ${p.m2}(self): return ${p.v * 3}`,
    "",
    "out = []",
    `for cls in [${p.order.join(", ")}]:`,
    "    try:",
    "        cls()",
    '        out.append(cls.__name__ + ":yes")',
    "    except TypeError:",
    '        out.append(cls.__name__ + ":no")',
    'print(" ".join(out))',
  ].join("\n");
}

export const template: Template = {
  id: "tpl-abc-instantiation",
  version: "1",
  nodeIds: ["oop.abstraction.abstract-classes"],
  type: "output",
  subconcepts: ["python-abc", "abstract-cannot-instantiate"],
  languages: ["python"],
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 6311);
    const difficulty = difficultyOf(seed);
    const [m1, m2] = r.shuffle(["area", "perimeter", "name", "size", "cost", "weight"]).slice(0, 2);
    const all = ["Base", "Full", "Part", "Sub"];
    const order = difficulty === "easy" ? r.shuffle(["Base", "Full", "Part"]) : r.shuffle(all);
    const v = r.int(2, 9);
    const p: P = { order, m1, m2, v };
    const code = { python: program(p) };
    const lineTags = { python: tagLines(code.python, [["@abstractmethod", "python-abc"], ["cls()", "abstract-cannot-instantiate"]]) };
    const show = (ok: (c: string) => boolean) => order.map((c) => `${c}:${ok(c) ? "yes" : "no"}`).join(" ");
    const truthOk = (c: string) => c === "Full" || c === "Sub";
    return {
      params: p,
      stem: `Base(ABC) has abstract methods ${m1}() and ${m2}(). Full implements both, Part implements only ${m1}(), and Sub(Part) adds ${m2}(). For each class in [${order.join(", ")}] the program tries to create an object and records yes, or no when TypeError is raised. What is printed?`,
      difficulty,
      watchedVars: ["cls", "out"],
      code,
      lineTags,
      mutations: [
        { tag: "abstract-instantiable", whyWrong: "This output creates a Base object. A class whose abstract methods are not all implemented cannot be instantiated; Base() raises TypeError.", code: { python: literal("python", show((c) => truthOk(c) || c === "Base")) } },
        { tag: "abstract-subclass-auto-concrete", whyWrong: `This output treats Part as concrete. Part still lacks ${m2}(), so Part() raises TypeError.`, code: { python: literal("python", show((c) => truthOk(c) || c === "Part")) } },
        { tag: "abstract-child-stays-abstract", whyWrong: `This output still treats Sub as abstract. Sub inherits ${m1}() from Part and adds ${m2}(), so nothing abstract is left.`, code: { python: literal("python", show((c) => c === "Full")) } },
        { tag: "abstract-check-at-call", whyWrong: "This output lets every object be created, as if the error came only when an abstract method is called. abc raises the TypeError at creation.", code: { python: literal("python", show(() => true)) } },
      ],
      explain: (answer) => `Full and Sub implement both abstract methods, so they can be created; Base and Part still have an abstract method, so creating them raises TypeError. Output: ${answer}`,
    };
  },
};
