/**
 * Output questions on which statements run which constructor. Each constructor prints one letter: D (default),
 * P (parameterized), C (copy); C++ copy assignment prints '='. Every instance contains a copy-initialisation,
 * a by-value call, an assignment, an object array and a direct copy, so each misconception shows up.
 * C++: T c = a is copy construction; pass-by-value copies; T arr[2] default-constructs both elements.
 * Java/Python: assignment and argument passing copy references only; new T[2] / [None] * 2 build no objects.
 * Wrong options are executed mutations of the program that act out each misreading.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Op =
  | { k: "def"; name: string }
  | { k: "par"; name: string; val: number }
  | { k: "cinit"; name: string; src: string }
  | { k: "dcopy"; name: string; src: string }
  | { k: "val"; src: string }
  | { k: "ref"; src: string }
  | { k: "asg"; dst: string; src: string }
  | { k: "arr"; name: string; size: number };

type Mut = null | "valNoCopy" | "cinitAssign" | "asgCopy" | "arrNone" | "refCopies" | "refAssignCopies" | "useCopies" | "arrBuilds" | "dcopyNone";

function cpp(ops: Op[], mut: Mut): string {
  let tmp = 0;
  const line = (o: Op): string => {
    switch (o.k) {
      case "def": return `T ${o.name};`;
      case "par": return `T ${o.name}(${o.val});`;
      case "cinit": return mut === "cinitAssign" ? `T ${o.name}; ${o.name} = ${o.src};` : `T ${o.name} = ${o.src};`;
      case "dcopy": return `T ${o.name}(${o.src});`;
      case "val": return `byVal(${o.src});`;
      case "ref": return `byRef(${o.src});`;
      case "asg": return mut === "asgCopy" ? `T t${tmp}(${o.src}); (void)t${tmp++};` : `${o.dst} = ${o.src};`;
      case "arr": return mut === "arrNone" ? `T *${o.name}[${o.size}] = {}; (void)${o.name};` : `T ${o.name}[${o.size}];`;
    }
  };
  return [
    "#include <iostream>",
    "struct T {",
    "    int v;",
    "    T() : v(0) { std::cout << \"D\"; }",
    "    T(int x) : v(x) { std::cout << \"P\"; }",
    "    T(const T &o) : v(o.v) { std::cout << \"C\"; }",
    "    T &operator=(const T &o) { v = o.v; std::cout << \"=\"; return *this; }",
    "};",
    mut === "valNoCopy" ? "void byVal(const T &t) { (void)t; }" : "void byVal(T t) { (void)t; }",
    mut === "refCopies" ? "void byRef(T t) { (void)t; }" : "void byRef(const T &t) { (void)t; }",
    "int main() {",
    ...ops.map((o) => "    " + line(o)),
    "    " + ops.flatMap((o) => ("name" in o && !(o.k === "arr" && mut === "arrNone") ? [`(void)${o.name};`] : [])).join(" "),
    "    std::cout << std::endl;",
    "    return 0;",
    "}",
  ].join("\n");
}

function java(ops: Op[], mut: Mut): string {
  const line = (o: Op): string => {
    switch (o.k) {
      case "def": return `T ${o.name} = new T();`;
      case "par": return `T ${o.name} = new T(${o.val});`;
      case "cinit": return mut === "refAssignCopies" ? `T ${o.name} = new T(${o.src});` : `T ${o.name} = ${o.src};`;
      case "dcopy": return mut === "dcopyNone" ? `T ${o.name} = ${o.src};` : `T ${o.name} = new T(${o.src});`;
      case "val": case "ref": return `use(${o.src});`;
      case "asg": return mut === "refAssignCopies" ? `${o.dst} = new T(${o.src});` : `${o.dst} = ${o.src};`;
      case "arr": return mut === "arrBuilds" ? `T[] ${o.name} = {${Array(o.size).fill("new T()").join(", ")}};` : `T[] ${o.name} = new T[${o.size}];`;
    }
  };
  return [
    "public class Main {",
    "    static class T {",
    "        int v;",
    "        T() { System.out.print(\"D\"); }",
    "        T(int x) { v = x; System.out.print(\"P\"); }",
    "        T(T o) { v = o.v; System.out.print(\"C\"); }",
    "    }",
    mut === "useCopies" ? "    static void use(T t) { t = new T(t); }" : "    static void use(T t) { t.v++; }",
    "    public static void main(String[] args) {",
    ...ops.map((o) => "        " + line(o)),
    "        System.out.println();",
    "    }",
    "}",
  ].join("\n");
}

function python(ops: Op[], mut: Mut): string {
  const line = (o: Op): string => {
    switch (o.k) {
      case "def": return `${o.name} = T()`;
      case "par": return `${o.name} = T(${o.val})`;
      case "cinit": return mut === "refAssignCopies" ? `${o.name} = T(${o.src})` : `${o.name} = ${o.src}`;
      case "dcopy": return mut === "dcopyNone" ? `${o.name} = ${o.src}` : `${o.name} = T(${o.src})`;
      case "val": case "ref": return `use(${o.src})`;
      case "asg": return mut === "refAssignCopies" ? `${o.dst} = T(${o.src})` : `${o.dst} = ${o.src}`;
      case "arr": return mut === "arrBuilds" ? `${o.name} = [T() for _ in range(${o.size})]` : `${o.name} = [None] * ${o.size}`;
    }
  };
  return [
    "class T:",
    "    def __init__(self, x=None):",
    "        if x is None:",
    "            self.v = 0",
    "            print(\"D\", end=\"\")",
    "        elif isinstance(x, T):",
    "            self.v = x.v",
    "            print(\"C\", end=\"\")",
    "        else:",
    "            self.v = x",
    "            print(\"P\", end=\"\")",
    "def use(t):",
    mut === "useCopies" ? "    t = T(t)" : "    t.v += 1",
    ...ops.map(line),
    "print()",
  ].join("\n");
}

function program(lang: Lang, ops: Op[], mut: Mut): string {
  return lang === "cpp" ? cpp(ops, mut) : lang === "java" ? java(ops, mut) : python(ops, mut);
}

const LANGS: Lang[] = ["cpp", "java", "python"];

export const template: Template = {
  id: "tpl-ctor-call-trace",
  version: "1",
  nodeIds: ["oop.ctor.types"],
  type: "output",
  subconcepts: ["default-constructor", "parameterized-constructor", "copy-constructor"],
  languages: LANGS,
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 6061);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const extra = { easy: 0, medium: 1, hard: 2, exam_plus: 3 }[difficulty];
    const names = ["c", "d", "e", "f", "g", "h"];
    const objs = ["a", "b"];
    const ops: Op[] = [{ k: "def", name: "a" }, { k: "par", name: "b", val: r.int(1, 9) }];
    const pick = () => objs[r.int(0, objs.length - 1)];
    const kinds: Op["k"][] = r.shuffle(["cinit", "dcopy", "val", "asg", "arr", ...Array.from({ length: extra }, () => (["ref", "def", "par", "val", "dcopy"] as const)[r.int(0, 4)])]);
    let arrN = 0;
    for (const k of kinds) {
      if (k === "cinit" || k === "dcopy" || k === "def" || k === "par") {
        const name = names.shift()!;
        if (k === "def") ops.push({ k, name });
        else if (k === "par") ops.push({ k, name, val: r.int(1, 9) });
        else ops.push({ k, name, src: pick() });
        objs.push(name);
      } else if (k === "val" || k === "ref") ops.push({ k, src: pick() });
      else if (k === "asg") {
        const dst = pick();
        let src = pick();
        while (src === dst) src = pick();
        ops.push({ k, dst, src });
      } else ops.push({ k: "arr", name: arrN++ ? "arr2" : "arr", size: r.int(2, 3) });
    }
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, ops, null);
      lineTags[l] = tagLines(code[l]!, [["T()", "default-constructor"], ["T(int x)", "parameterized-constructor"], ["T(const T &o)", "copy-constructor"], ["T(T o)", "copy-constructor"], ["isinstance(x, T)", "copy-constructor"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, ops, mm)]));
    const M = (tag: string, whyWrong: string, mm: Mut) => ({ tag, whyWrong, code: mut(mm) });
    return {
      params: { ops },
      stem: "Each constructor prints one letter: D (default), P (parameterized), C (copy); in C++ the copy assignment operator prints '='. Nothing else prints until the final newline. What is printed?",
      difficulty,
      watchedVars: [],
      code,
      lineTags,
      mutations: [
        M("copy-ctor-missed", "C++: this output misses the copy made when an object is passed by value — the parameter is copy-constructed (C).", "valNoCopy"),
        M("copy-vs-assignment", "C++: this output treats T c = a; as default construction followed by assignment. A declaration with = initialises the new object with the copy constructor (C).", "cinitAssign"),
        M("copy-vs-assignment", "C++: this output treats assignment to an existing object as a copy construction. x = y; on an existing x calls operator= ('='), not a constructor.", "asgCopy"),
        M("object-array-construction", "C++: this output skips the array. T arr[n]; default-constructs every element (one D each).", "arrNone"),
        M("ref-param-copied", "C++: this output copies an argument passed by const reference. A reference parameter binds to the caller's object; nothing is constructed.", "refCopies"),
        M("reference-copy-assumed", "Java/Python: this output treats assignment (and initialising from another variable) as a copy. It only copies the reference; no constructor runs.", "refAssignCopies"),
        M("ref-param-copied", "Java/Python: this output makes a copy when an object is passed to a method. Only the reference is passed; no constructor runs.", "useCopies"),
        M("object-array-construction", "Java/Python: this output builds objects for the array. new T[n] (or [None] * n) creates only null/None slots.", "arrBuilds"),
        M("copy-ctor-missed", "Java/Python: this output misses the explicit copy. new T(b) / T(b) does call the copy constructor (C).", "dcopyNone"),
      ],
      explain: (answer) => "C++ constructs a copy for T c = a, T d(b) and every by-value argument, calls operator= for assignment to an existing object, and default-constructs each element of T arr[n]. Java and Python copy only references on assignment and argument passing; only an explicit new T(b) / T(b) copies, and new T[n] / [None] * n builds no objects. Output: " + answer,
    };
  },
};
