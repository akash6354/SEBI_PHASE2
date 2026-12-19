/**
 * Output questions on references and dynamic allocation (C/C++):
 *   C++: int &ref = a is an alias, so ref *= 2 changes a; bump(int &r, ...) changes the caller's variable;
 *   C:   the same effects through int *ref = &a and bump(int *r, ...);
 * then an array of n ints is allocated dynamically (new[] / malloc), filled with i*k + s, summed and released with
 * the matching call (delete[] / free), so nothing leaks under the sanitizers.
 * Wrong options are executed mutations: the alias treated as a copy, the parameter treated as a copy, and the
 * array filled one index off.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type P = { a: number; b: number; n: number; k: number; s: number };
type Mut = null | "aliasCopy" | "paramCopy" | "fillOff";

function program(lang: Lang, p: P, mut: Mut): string {
  const cpp = lang === "cpp";
  const fill = mut === "fillOff" ? `(i + 1) * ${p.k} + ${p.s}` : `i * ${p.k} + ${p.s}`;
  const bumpDef = cpp
    ? (mut === "paramCopy" ? "void bump(int r, int v) { r += v; (void)r; }" : "void bump(int &r, int v) { r += v; }")
    : (mut === "paramCopy" ? "void bump(int r, int v) { r += v; (void)r; }" : "void bump(int *r, int v) { *r += v; }");
  const alias = cpp
    ? (mut === "aliasCopy" ? ["    int ref = a;", "    ref *= 2;", "    (void)ref;"] : ["    int &ref = a;", "    ref *= 2;"])
    : (mut === "aliasCopy" ? ["    int ref = a;", "    ref *= 2;", "    (void)ref;"] : ["    int *ref = &a;", "    *ref *= 2;"]);
  const call = cpp || mut === "paramCopy" ? `    bump(a, ${p.b});` : `    bump(&a, ${p.b});`;
  return [
    cpp ? "#include <iostream>" : "#include <stdio.h>\n#include <stdlib.h>",
    bumpDef,
    cpp ? "int main() {" : "int main(void) {",
    `    int a = ${p.a};`,
    ...alias,
    call,
    cpp ? `    int *arr = new int[${p.n}];` : `    int *arr = (int *)malloc(${p.n} * sizeof(int));`,
    ...(cpp ? [] : ["    if (arr == NULL) return 1;"]),
    `    for (int i = 0; i < ${p.n}; i++) arr[i] = ${fill};`,
    "    int sum = 0;",
    `    for (int i = 0; i < ${p.n}; i++) sum += arr[i];`,
    cpp ? "    delete[] arr;" : "    free(arr);",
    cpp ? '    std::cout << a << " " << sum << std::endl;' : '    printf("%d %d\\n", a, sum);',
    "    return 0;",
    "}",
  ].join("\n");
}

const LANGS: Lang[] = ["c", "cpp"];

export const template: Template = {
  id: "tpl-ref-dynamic",
  version: "1",
  nodeIds: ["lang.memory.references-dynamic"],
  type: "output",
  subconcepts: ["cpp-reference-alias", "new-delete", "malloc-free"],
  languages: LANGS,
  seeds: 100,
  generate(seed) {
    const r = prng(seed + 2626);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const p: P = { a: r.int(2, 15), b: r.int(2, 9), n: { easy: 3, medium: 4, hard: 5, exam_plus: 6 }[difficulty], k: r.int(2, 5), s: r.int(1, 9) };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["int &ref", "cpp-reference-alias"], ["int &r", "cpp-reference-alias"], ["new int", "new-delete"], ["delete[]", "new-delete"], ["malloc", "malloc-free"], ["free(arr)", "malloc-free"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, p, mm)]));
    const sum = Array.from({ length: p.n }, (_, i) => i * p.k + p.s).reduce((x, y) => x + y, 0);
    return {
      params: p,
      stem: `a starts at ${p.a}. Through an alias (a C++ reference, or a pointer in C) a is doubled, then bump adds ${p.b} to it through a reference/pointer parameter. Next a dynamically allocated array of ${p.n} ints is filled with i*${p.k} + ${p.s}, summed and freed. What is printed?`,
      difficulty,
      watchedVars: ["a", "sum"],
      code,
      lineTags,
      mutations: [
        { tag: "reference-copy-assumed", whyWrong: `This output treats ref as a separate copy, so doubling it leaves a at ${p.a}. A reference (or pointer to a) names the same variable.`, code: mut("aliasCopy") },
        { tag: "reference-copy-assumed", whyWrong: "This output passes a by value to bump, so the caller's a does not change. A reference or pointer parameter lets bump modify the caller's variable.", code: mut("paramCopy") },
        { tag: "dynamic-array-miscount", whyWrong: `This output fills the array starting from index 1. The loop starts at i = 0, so the first element is ${p.s}.`, code: mut("fillOff") },
      ],
      explain: (answer) => `a: ${p.a} × 2 = ${p.a * 2}, then + ${p.b} = ${p.a * 2 + p.b}. The array holds i*${p.k} + ${p.s} for i = 0..${p.n - 1}, summing to ${sum}; it is released with ${"delete[]"} (C++) or free (C), so nothing leaks. Output: ${answer}`,
    };
  },
};
