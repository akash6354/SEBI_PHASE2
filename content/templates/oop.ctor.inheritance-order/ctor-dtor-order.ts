/**
 * Output questions on construction/destruction order in an inheritance chain.
 * C++: members are built before the class's own body, bases before derived; destruction is the exact reverse.
 * Java: each class's static block runs once, on first use, base first; constructor bodies run base first.
 * Python: __init__ runs a base initializer only where super().__init__() is called (before or after the
 * print, or not at all).
 * The correct answer always comes from running the real program. Each wrong option is a small program that
 * prints the order a learner holding that misconception predicts (the same misreading applied to this exact
 * hierarchy); it is executed like every other option.
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Super = "before" | "after" | "none";
type P = { depth: number; members: (number | null)[]; second: number | null; supers: Super[] };
const NAMES = ["A", "B", "C"];

function literal(lang: Lang, text: string): string {
  if (lang === "python") return `print("${text}")`;
  if (lang === "java") return JAVA_MAIN(`        System.out.println("${text}");`);
  if (lang === "cpp") return CPP_MAIN(`    std::cout << "${text}" << std::endl;`);
  return C_MAIN(`    printf("${text}\\n");`);
}

function cpp(p: P): string {
  const lines = [
    "#include <iostream>",
    "const char *sep = \"\";",
    "void say(const char *s) { std::cout << sep << s; sep = \" \"; }",
    "struct M {",
    "    const char *a, *b;",
    "    M(const char *x, const char *y) : a(x), b(y) { say(a); }",
    "    ~M() { say(b); }",
    "};",
  ];
  for (let i = 0; i < p.depth; i++) {
    const n = NAMES[i];
    const base = i === 0 ? "" : ` : ${NAMES[i - 1]}`;
    const mem = p.members[i] !== null ? `    M m{"M${p.members[i]}", "~M${p.members[i]}"};\n` : "";
    lines.push(`struct ${n}${base} {\n${mem}    ${n}() { say("${n}"); }\n    ${i === 0 ? "virtual " : ""}~${n}() { say("~${n}"); }\n};`);
  }
  const last = NAMES[p.depth - 1];
  lines.push("int main() {", `    { ${last} obj; }`);
  if (p.second !== null) lines.push('    say("|");', `    A *p = new ${NAMES[p.second]};`, "    delete p;");
  lines.push("    std::cout << std::endl;", "    return 0;", "}");
  return lines.join("\n");
}

function java(p: P): string {
  const cls: string[] = [];
  for (let i = 0; i < p.depth; i++) {
    const n = NAMES[i];
    cls.push(`    static class ${n}${i === 0 ? "" : ` extends ${NAMES[i - 1]}`} {\n        static { say("s${n}"); }\n        ${n}() { say("${n}"); }\n    }`);
  }
  const last = NAMES[p.depth - 1];
  const body = [`        new ${last}();`];
  if (p.second !== null) body.push('        say("|");', `        new ${NAMES[p.second]}();`);
  body.push("        System.out.println();");
  return JAVA_MAIN(body.join("\n"), ["    static String sep = \"\";", "    static void say(String s) { System.out.print(sep + s); sep = \" \"; }", ...cls].join("\n"));
}

function python(p: P): string {
  const lines = ["out = []"];
  for (let i = 0; i < p.depth; i++) {
    const n = NAMES[i];
    const s = i === 0 ? "none" : p.supers[i];
    lines.push(`class ${n}${i === 0 ? "" : `(${NAMES[i - 1]})`}:`, "    def __init__(self):");
    if (s === "before") lines.push("        super().__init__()");
    lines.push(`        out.append("${n}")`);
    if (s === "after") lines.push("        super().__init__()");
  }
  const last = NAMES[p.depth - 1];
  lines.push(`${last}()`);
  if (p.second !== null) lines.push('out.append("|")', `${NAMES[p.second]}()`);
  lines.push('print(" ".join(out))');
  return lines.join("\n");
}

// ---- misconception models (token sequences) ----
function cppModel(p: P, mode: "derivedFirst" | "dtorSame" | "memberAfter"): string {
  const build = (k: number) => {
    const t: string[] = [];
    const order = mode === "derivedFirst" ? [...Array(k + 1).keys()].reverse() : [...Array(k + 1).keys()];
    for (const i of order) {
      const m = p.members[i] !== null ? [`M${p.members[i]}`] : [];
      t.push(...(mode === "memberAfter" ? [NAMES[i], ...m] : [...m, NAMES[i]]));
    }
    return t;
  };
  const destroy = (k: number) => {
    const t: string[] = [];
    const order = mode === "dtorSame" ? [...Array(k + 1).keys()] : [...Array(k + 1).keys()].reverse();
    for (const i of order) {
      const m = p.members[i] !== null ? [`~M${p.members[i]}`] : [];
      t.push(...(mode === "memberAfter" ? [...m, `~${NAMES[i]}`] : [`~${NAMES[i]}`, ...m]));
    }
    return t;
  };
  const t = [...build(p.depth - 1), ...destroy(p.depth - 1)];
  if (p.second !== null) t.push("|", ...build(p.second), ...destroy(p.second));
  return t.join(" ");
}

function javaModel(p: P, mode: "derivedFirst" | "staticEvery" | "staticInterleaved"): string {
  const seen = new Set<number>();
  const make = (k: number) => {
    const t: string[] = [];
    const idx = [...Array(k + 1).keys()];
    if (mode === "staticInterleaved") {
      for (const i of idx) { if (!seen.has(i)) { t.push(`s${NAMES[i]}`); seen.add(i); } t.push(NAMES[i]); }
      return t;
    }
    for (const i of idx) if (mode === "staticEvery" || !seen.has(i)) { t.push(`s${NAMES[i]}`); seen.add(i); }
    t.push(...(mode === "derivedFirst" ? [...idx].reverse() : idx).map((i) => NAMES[i]));
    return t;
  };
  const t = make(p.depth - 1);
  if (p.second !== null) t.push("|", ...make(p.second));
  return t.join(" ");
}

function pyModel(p: P, mode: "baseFirst" | "derivedFirst" | "noChain"): string {
  const make = (k: number) => {
    if (mode === "noChain") return [NAMES[k]];
    const idx = [...Array(k + 1).keys()];
    return (mode === "derivedFirst" ? idx.reverse() : idx).map((i) => NAMES[i]);
  };
  const t = make(p.depth - 1);
  if (p.second !== null) t.push("|", ...make(p.second));
  return t.join(" ");
}

const LANGS: Lang[] = ["cpp", "java", "python"];

export const template: Template = {
  id: "tpl-ctor-dtor-order",
  version: "1",
  nodeIds: ["oop.ctor.inheritance-order"],
  type: "output",
  subconcepts: ["base-ctor-first", "derived-dtor-first", "member-ctor-order", "static-init-order"],
  languages: LANGS,
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 9001);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const depth = difficulty === "easy" ? 2 : 3;
    const members: (number | null)[] = Array.from({ length: depth }, () => null);
    // at least one member object, more at higher difficulty
    const mc = { easy: 1, medium: 1, hard: 2, exam_plus: 2 }[difficulty];
    const slots = r.shuffle([...Array(depth).keys()]).slice(0, mc);
    slots.forEach((s, j) => { members[s] = j + 1; });
    const second = difficulty === "hard" || difficulty === "exam_plus" ? r.int(1, depth - 1) : null;
    const supers: Super[] = ["none", ...Array.from({ length: depth - 1 }, () => (["before", "after", "none"] as const)[r.int(0, 2)])];
    const p: P = { depth, members, second, supers };
    const code: Partial<Record<Lang, string>> = { cpp: cpp(p), java: java(p), python: python(p) };
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) lineTags[l] = tagLines(code[l]!, [["M m{", "member-ctor-order"], ["~", "derived-dtor-first"], ["static {", "static-init-order"], ["super().__init__()", "base-ctor-first"], [" : A {", "base-ctor-first"], ["extends", "base-ctor-first"]]);
    const per = (f: (l: Lang) => string) => Object.fromEntries(LANGS.map((l) => [l, f(l)]));
    // a language-specific misreading: other languages keep the real program (same output → not used as an option)
    const only = (lang: Lang, model: () => string) => per((l) => (l === lang ? literal(l, model()) : code[l]!));
    return {
      params: p,
      stem: "Each constructor (and, in C++, each destructor and member object) records its name; in Java each static block records s + the class name. What is printed?",
      difficulty,
      watchedVars: [],
      code,
      lineTags,
      mutations: [
        { tag: "ctor-order-derived-first", whyWrong: "This output runs the most-derived constructor first. The base part is built first (C++/Java always; Python only where super().__init__() runs before the body).", code: per((l) => literal(l, l === "cpp" ? cppModel(p, "derivedFirst") : l === "java" ? javaModel(p, "derivedFirst") : pyModel(p, "derivedFirst"))) },
        { tag: "dtor-order-same-as-ctor", whyWrong: "C++: this output destroys in construction order. Destruction is the exact reverse: derived destructor body, then its members, then the base.", code: only("cpp", () => cppModel(p, "dtorSame")) },
        { tag: "member-after-body", whyWrong: "C++: this output builds member objects after the class's constructor body. Members are constructed before the body runs (and destroyed after the destructor body).", code: only("cpp", () => cppModel(p, "memberAfter")) },
        { tag: "java-static-init-order", whyWrong: "Java: this output runs the static blocks again for every new object. A class's static block runs once, when the class is first used, base classes first.", code: only("java", () => javaModel(p, "staticEvery")) },
        { tag: "java-static-init-order", whyWrong: "Java: this output runs each static block just before that class's constructor body. All static blocks of the chain run first (base first), then the constructor bodies.", code: only("java", () => javaModel(p, "staticInterleaved")) },
        { tag: "python-init-not-chained", whyWrong: "Python: this output assumes the base __init__ always runs first. It runs only where super().__init__() is called — before the print, after it, or not at all.", code: only("python", () => pyModel(p, "baseFirst")) },
        { tag: "python-init-not-chained", whyWrong: "Python: this output assumes no base __init__ runs. A subclass __init__ that calls super().__init__() does run the base initializer at that point.", code: only("python", () => pyModel(p, "noChain")) },
      ],
      explain: (answer) => "C++ builds base → members → body at each level and destroys in exactly the reverse order. Java runs each static block once on first use (base first), then constructor bodies base first. Python runs a base __init__ only where super().__init__() is called. Output: " + answer,
    };
  },
};
