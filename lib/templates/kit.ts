/**
 * Small shared helpers for authoring templates (content/templates/**). Pure string builders only — the
 * answer of every instance still comes from running the generated program in Piston.
 */
import type { Difficulty, Lang } from "@/lib/content/schemas";
import { CPP_MAIN, JAVA_MAIN, prng, tagLines, type Template } from "./types";

/** The authored code languages (D-023: no new C questions). */
export const LANGS3: Lang[] = ["cpp", "java", "python"];

/** Moderate pool size per new template: 12 seeds per difficulty (×languages). */
export const MEDIUM_SEEDS = 48;

export const difficultyOf = (seed: number): Difficulty => (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];

/** Escapes text for a double-quoted string literal in C++, Java and Python. */
export const q = (s: string) => `"${s.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;

/** C++ program from body lines (indented 4) plus optional helpers above main. */
export const cppProg = (lines: string[], extra = "", includes = "#include <iostream>") =>
  CPP_MAIN(lines.map((l) => "    " + l).join("\n"), extra, includes);

/** Java program (class Main) from body lines (indented 8) plus optional members and imports. */
export const javaProg = (lines: string[], extra = "", imports = "") =>
  JAVA_MAIN(lines.map((l) => "        " + l).join("\n"), extra, imports);

/** A program that prints `text` verbatim — used for a mutation whose wrong output is modelled, not re-run code. */
export function literal(lang: Lang, text: string): string {
  const lines = text.split("\n");
  if (lang === "python") return lines.map((l) => `print(${q(l)})`).join("\n");
  if (lang === "java") return javaProg(lines.map((l) => `System.out.println(${q(l)});`));
  if (lang === "cpp") return cppProg(lines.map((l) => `std::cout << ${q(l)} << std::endl;`));
  return `#include <stdio.h>\nint main(void) {\n${lines.map((l) => `    puts(${q(l)});`).join("\n")}\n    return 0;\n}`;
}

/** Builds a per-language record from a function. */
export function perLang<T>(langs: Lang[], f: (l: Lang) => T): Partial<Record<Lang, T>> {
  return Object.fromEntries(langs.map((l) => [l, f(l)])) as Partial<Record<Lang, T>>;
}

/**
 * Inserts distinct values into a BST stored as a level-order array (children of i at 2i + 1 and 2i + 2, -1 for
 * an empty slot). Returns null when the tree would be deeper than maxDepth edges. Trailing empty slots are trimmed.
 */
export function bstArray(values: number[], maxDepth: number): number[] | null {
  const size = 2 ** (maxDepth + 1) - 1;
  const t = new Array<number>(size).fill(-1);
  for (const v of values) {
    let i = 0;
    while (i < size && t[i] !== -1) i = v < t[i] ? 2 * i + 1 : 2 * i + 2;
    if (i >= size) return null;
    t[i] = v;
  }
  let end = t.length;
  while (end > 0 && t[end - 1] === -1) end--;
  return t.slice(0, end);
}

/**
 * A program that computes integer formulas and prints `name=value` pairs separated by spaces. Expressions use
 * + - * / % ( ), variable names, and the helpers cdiv(a, b) (ceiling division), pw(a, k) (integer power) and
 * clog2(x) (smallest k with 2^k >= x). "/" is integer division in every language ("//" in Python). All values
 * are 64-bit (long) in C++/Java. Used for formula questions (index sizes, tree counts, recurrences).
 */
export function formulaProgram(lang: Lang, vars: [string, number][], outs: [string, string][]): string {
  const used = (fn: string) => outs.some(([, e]) => e.includes(fn + "("));
  if (lang === "python") {
    const helpers = [
      ...(used("cdiv") ? ["def cdiv(a, b):", "    return -(-a // b)"] : []),
      ...(used("pw") ? ["def pw(a, k):", "    return a ** k"] : []),
      ...(used("clog2") ? ["def clog2(x):", "    k = 0", "    while (1 << k) < x:", "        k += 1", "    return k"] : []),
    ];
    return [
      ...helpers,
      ...vars.map(([n, v]) => `${n} = ${v}`),
      `print(${outs.map(([n, e]) => `"${n}=" + str(${e.replace(/\//g, "//")})`).join(' + " " + ')})`,
    ].join("\n");
  }
  const java = lang === "java";
  const st = java ? "    static " : "";
  const helpers = [
    ...(used("cdiv") ? [`${st}long cdiv(long a, long b) { return (a + b - 1) / b; }`] : []),
    ...(used("pw") ? [`${st}long pw(long a, long k) { long r = 1; while (k-- > 0) r *= a; return r; }`] : []),
    ...(used("clog2") ? [`${st}long clog2(long x) { long k = 0; while ((1L << k) < x) k++; return k; }`] : []),
  ].join("\n");
  const body = [
    // [[maybe_unused]]: a mutated formula may drop a variable, which must not trigger -Wunused-variable
    ...vars.map(([n, v]) => `${java ? "" : "[[maybe_unused]] "}long ${n} = ${v};`),
    java
      ? `System.out.println(${outs.map(([n, e]) => `"${n}=" + (${e})`).join(' + " " + ')});`
      : `std::cout << ${outs.map(([n, e]) => `"${n}=" << (${e})`).join(' << " " << ')} << std::endl;`,
  ];
  return java ? javaProg(body, helpers) : cppProg(body, helpers);
}

export type FormulaSpec = {
  id: string;
  nodeIds: string[];
  type: Template["type"];
  subconcepts: string[];
  salt: number;
  seeds?: number;
  /** Subset of C++/Java/Python to emit (default all three), e.g. ["cpp"] for a C/C++-only node. */
  languages?: Lang[];
  build: (r: ReturnType<typeof prng>, difficulty: Difficulty) => null | {
    params: Record<string, unknown>;
    vars: [string, number][];
    outs: [string, string][];
    stem: string;
    explain: (answer: string) => string;
    mutations: { tag: string; whyWrong: string; outs: [string, string][] }[];
    lineTags?: [string, string][];
  };
};

/** A complete template whose programs are integer-formula programs (see formulaProgram), in C++, Java and Python. */
export function formulaTemplate(spec: FormulaSpec): Template {
  return {
    id: spec.id,
    version: "1",
    nodeIds: spec.nodeIds,
    type: spec.type,
    subconcepts: spec.subconcepts,
    languages: spec.languages ?? LANGS3,
    seeds: spec.seeds ?? MEDIUM_SEEDS,
    generate(seed) {
      const difficulty = difficultyOf(seed);
      const b = spec.build(prng(seed + spec.salt), difficulty);
      if (!b) return null;
      const langs = spec.languages ?? LANGS3;
      const code = perLang(langs, (l) => formulaProgram(l, b.vars, b.outs));
      const lineTags = perLang(langs, (l) => tagLines(code[l]!, b.lineTags ?? []));
      return {
        params: b.params,
        stem: b.stem,
        difficulty,
        watchedVars: b.vars.map(([n]) => n),
        code,
        lineTags,
        mutations: b.mutations.map((m) => ({ tag: m.tag, whyWrong: m.whyWrong, code: perLang(langs, (l) => formulaProgram(l, b.vars, m.outs)) })),
        explain: (answer) => b.explain(answer),
      };
    },
  };
}

/** Python / Java / C++ boolean spelling. */
export const boolText = (lang: Lang, b: boolean) => (lang === "python" ? (b ? "True" : "False") : b ? "true" : "false");

/**
 * A template whose instances are hand-written programs: `program(lang, p, null)` is shown to the learner and its
 * Piston output is the answer; `program(lang, p, mut)` for each mutation key is the mutated program whose output
 * becomes that wrong option. Each mutation carries its own misconception tag (one tag per instance).
 */
export type ProgramSpec<P> = {
  id: string;
  version?: string;
  nodeIds: string[];
  type: Template["type"];
  subconcepts: string[];
  languages: Lang[];
  salt: number;
  seeds?: number;
  build: (r: ReturnType<typeof prng>, difficulty: Difficulty) => P | null;
  program: (lang: Lang, p: P, mut: string | null) => string;
  stem: (p: P) => string;
  watchedVars: string[];
  lineTags?: [string, string][];
  mutations: (p: P) => { mut: string; tag: string; whyWrong: string }[];
  explain: (p: P, answer: string) => string;
  /** error_class: options are outcome labels of the runs (see outcomeLabel in lib/templates/pool.ts). */
  classifyOutcome?: boolean;
};

export function programTemplate<P extends Record<string, unknown>>(spec: ProgramSpec<P>): Template {
  return {
    id: spec.id,
    version: spec.version ?? "1",
    nodeIds: spec.nodeIds,
    type: spec.type,
    subconcepts: spec.subconcepts,
    languages: spec.languages,
    seeds: spec.seeds ?? MEDIUM_SEEDS,
    generate(seed) {
      const difficulty = difficultyOf(seed);
      const p = spec.build(prng(seed + spec.salt), difficulty);
      if (!p) return null;
      const code = perLang(spec.languages, (l) => spec.program(l, p, null));
      const lineTags = perLang(spec.languages, (l) => tagLines(code[l]!, spec.lineTags ?? []));
      return {
        params: p,
        stem: spec.stem(p),
        difficulty,
        watchedVars: spec.watchedVars,
        code,
        lineTags,
        mutations: spec.mutations(p).map((m) => ({ tag: m.tag, whyWrong: m.whyWrong, code: perLang(spec.languages, (l) => spec.program(l, p, m.mut)) })),
        explain: (answer) => spec.explain(p, answer),
        ...(spec.classifyOutcome ? { classifyOutcome: true } : {}),
      };
    },
  };
}
