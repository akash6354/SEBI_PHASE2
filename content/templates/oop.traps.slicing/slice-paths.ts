/**
 * Output questions (C++) on where object slicing happens. Derived overrides the virtual name() and value().
 * A Derived object is passed / stored several ways: by value into a Base parameter, by const Base&, through a
 * Base*, copied into a Base variable, and stored in a std::vector<Base>. Only the reference and pointer keep
 * the Derived behaviour; every by-value Base copy is sliced. The answer comes from execution; wrong options
 * print what each misreading predicts.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { MEDIUM_SEEDS, cppProg, difficultyOf, literal } from "@/lib/templates/kit";

const WAYS = ["val", "ref", "ptr", "copy", "vec"] as const;
type Way = (typeof WAYS)[number];
type P = { b: number; d: number; ways: Way[] };

const SRC: Record<Way, string> = {
  val: "byValue(obj)",
  ref: "byRef(obj)",
  ptr: "show(*ptr)",
  copy: "show(copy)",
  vec: "show(items[0])",
};
const KEEPS: Record<Way, boolean> = { val: false, ref: true, ptr: true, copy: false, vec: false };

function program(p: P): string {
  const extra = [
    "struct Base {",
    `    virtual std::string name() const { return "B"; }`,
    `    virtual int value() const { return ${p.b}; }`,
    "    virtual ~Base() = default;",
    "};",
    "struct Derived : Base {",
    `    std::string name() const override { return "D"; }`,
    `    int value() const override { return ${p.d}; }`,
    "};",
    "std::string show(const Base &x) { return x.name() + std::to_string(x.value()); }",
    "std::string byValue(Base x) { return show(x); }",
    "std::string byRef(const Base &x) { return show(x); }",
  ].join("\n");
  return cppProg([
    "Derived obj;",
    ...(p.ways.includes("ptr") ? ["const Base *ptr = &obj;"] : []),
    ...(p.ways.includes("copy") ? ["Base copy = obj;"] : []),
    ...(p.ways.includes("vec") ? ["std::vector<Base> items{obj};"] : []),
    `std::cout << ${p.ways.map((w) => SRC[w]).join(' << " " << ')} << std::endl;`,
  ], extra, "#include <iostream>\n#include <string>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-slice-paths",
  version: "1",
  nodeIds: ["oop.traps.slicing"],
  type: "output",
  subconcepts: ["object-slicing", "slicing-by-value-param", "avoid-slicing-reference"],
  languages: ["cpp"],
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 3889);
    const difficulty = difficultyOf(seed);
    const n = { easy: 3, medium: 4, hard: 5, exam_plus: 5 }[difficulty];
    // always one keeping path plus the by-value parameter and the vector, so each misreading changes the output
    const keep: Way = r.pick(["ref", "ptr"]);
    const rest = r.shuffle((["ref", "ptr", "copy"] as Way[]).filter((w) => w !== keep)).slice(0, n - 3);
    const ways = r.shuffle<Way>([keep, "val", "vec", ...rest]);
    const p: P = { b: r.int(1, 49), d: r.int(50, 99), ways };
    const code = { cpp: program(p) };
    const lineTags = { cpp: tagLines(code.cpp, [["Base copy = obj", "object-slicing"], ["byValue(Base x)", "slicing-by-value-param"], ["byRef(const Base &x)", "avoid-slicing-reference"], ["std::vector<Base>", "object-slicing"]]) };
    const D = `D${p.d}`, B = `B${p.b}`;
    const line = (keeps: (w: Way) => boolean) => ways.map((w) => (keeps(w) ? D : B)).join(" ");
    const lit = (t: string) => ({ cpp: literal("cpp", t) });
    return {
      params: p,
      stem: `C++: Derived overrides Base's virtual name() ("D" vs "B") and value() (${p.d} vs ${p.b}). A Derived obj is shown via ${ways.map((w) => ({ val: "a by-value Base parameter", ref: "a const Base& parameter", ptr: "a const Base* pointer", copy: "a Base variable copied from it", vec: "a std::vector<Base> holding it" })[w]).join(", ")}. Each prints name() + value(). What is printed?`,
      difficulty,
      watchedVars: ["obj", "copy", "items"],
      code,
      lineTags,
      mutations: [
        { tag: "virtual-survives-copy", whyWrong: "This output keeps Derived behaviour in every by-value copy. Copying a Derived into a Base object keeps only the Base part, so its virtual calls run Base's versions.", code: lit(line(() => true)) },
        { tag: "reference-slices", whyWrong: "This output slices the reference and pointer paths too. A Base& or Base* still refers to the whole Derived object, so virtual calls reach Derived.", code: lit(line(() => false)) },
        { tag: "container-keeps-derived", whyWrong: "This output lets std::vector<Base> keep the Derived object. The vector stores Base objects by value, so the element is a sliced copy.", code: lit(line((w) => KEEPS[w] || w === "vec")) },
        { tag: "param-copy-keeps-derived", whyWrong: "This output lets the by-value parameter keep Derived behaviour. Passing to a Base parameter by value copies only the Base part.", code: lit(line((w) => KEEPS[w] || w === "val")) },
      ],
      explain: (answer) => `Only a reference or pointer keeps the dynamic type. A by-value Base parameter, a Base variable and std::vector<Base> all hold sliced Base copies. Output: ${answer}`,
    };
  },
};
