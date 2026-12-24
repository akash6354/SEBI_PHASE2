/**
 * Trace questions on C++ object slicing: a std::vector<Shape> of Derived objects stores sliced copies, a vector
 * of const Shape* keeps them whole, a by-value Shape parameter slices, and a const Shape& does not. The program
 * prints every name. Wrong options are executed mutations: the value vector keeping Derived behaviour, references
 * and pointers slicing too, and the by-value parameter keeping Derived behaviour.
 */
import { cppProg, programTemplate } from "@/lib/templates/kit";

type P = { first: string; second: string; v: string; ref: string };

function program(_lang: string, p: P, mut: string | null): string {
  const extra = [
    'struct Shape { virtual std::string name() const { return "shape"; } virtual ~Shape() = default; };',
    'struct Circle : Shape { std::string name() const override { return "circle"; } };',
    'struct Square : Shape { std::string name() const override { return "square"; } };',
    mut === "paramKeeps" ? "std::string byValue(const Shape& s) { return s.name(); }" : "std::string byValue(Shape s) { return s.name(); }",
    mut === "refSlices" ? "std::string byRef(Shape s) { return s.name(); }" : "std::string byRef(const Shape& s) { return s.name(); }",
  ].join("\n");
  return cppProg([
    "Circle c;",
    "Square q;",
    mut === "vectorKeeps" ? `std::vector<const Shape*> vals = {&${p.first}, &${p.second}};` : `std::vector<Shape> vals = {${p.first}, ${p.second}};`,
    `std::vector<const Shape*> ptrs = {&${p.second}, &${p.first}};`,
    "std::string out;",
    mut === "vectorKeeps" ? 'for (const Shape* s : vals) out += s->name() + " ";' : 'for (const Shape& s : vals) out += s.name() + " ";',
    mut === "refSlices" ? 'for (const Shape* s : ptrs) out += Shape(*s).name() + " ";' : 'for (const Shape* s : ptrs) out += s->name() + " ";',
    `out += byValue(${p.v}) + " " + byRef(${p.ref});`,
    "std::cout << out << std::endl;",
  ], extra, "#include <iostream>\n#include <string>\n#include <vector>");
}

export const template = programTemplate<P>({
  id: "tpl-slicing-containers",
  nodeIds: ["oop.traps.slicing"],
  type: "trace",
  subconcepts: ["object-slicing", "slicing-by-value-param", "avoid-slicing-reference"],
  languages: ["cpp"],
  salt: 3191,
  build(r) {
    const [first, second] = r.shuffle(["c", "q"]);
    return { first, second, v: r.pick(["c", "q"]), ref: r.pick(["c", "q"]) };
  },
  program,
  stem: (p) => `Circle and Square override the virtual name() of Shape. With Circle c and Square q, vals is a std::vector<Shape> holding {${p.first}, ${p.second}}, ptrs is a std::vector<const Shape*> holding {&${p.second}, &${p.first}}, byValue takes a Shape and byRef a const Shape&. The program prints the names in vals, then in ptrs, then byValue(${p.v}) and byRef(${p.ref}). What is printed?`,
  watchedVars: ["out"],
  lineTags: [["std::vector<Shape> vals", "object-slicing"], ["byValue(Shape s)", "slicing-by-value-param"], ["byRef(const Shape& s)", "avoid-slicing-reference"]],
  mutations: () => [
    { mut: "vectorKeeps", tag: "container-keeps-derived", whyWrong: "This output keeps the Derived objects inside std::vector<Shape>. The vector stores Shape values, so each element is a sliced copy and name() returns \"shape\"." },
    { mut: "refSlices", tag: "reference-slices", whyWrong: "This output slices through pointers and references too. A const Shape& or const Shape* refers to the whole object, so the virtual call reaches the Derived name()." },
    { mut: "paramKeeps", tag: "param-copy-keeps-derived", whyWrong: "This output lets the by-value parameter keep its Derived behaviour. byValue's parameter is a new Shape copied from the argument: a sliced copy." },
  ],
  explain: (_p, answer) => `Copying a Derived into a Shape object (vector element, by-value parameter) keeps only the Shape part, so the call is Shape::name(). Pointers and references keep the dynamic type. Output: ${answer}`,
});
