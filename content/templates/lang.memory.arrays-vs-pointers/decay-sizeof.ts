/**
 * Output questions on arrays vs pointers (C/C++, 64-bit, 4-byte int): sizeof an array in its own scope is the
 * whole array; once passed to a function it decays to a pointer, so sizeof the parameter is 8; the function
 * writes through the pointer, changing the caller's array; and a[i], *(a + i) and i[a] all name the same element.
 * Wrong options are executed mutations: sizeof the parameter taken as the array size, the array treated as
 * copied into the function (caller unchanged), and the array treated as a pointer in its own scope (sizeof 8).
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type P = { vals: number[]; i: number; j: number; d: number };
type Mut = null | "sizeofParam" | "copied" | "arrayIsPointer";

function program(lang: Lang, p: P, mut: Mut): string {
  const n = p.vals.length;
  const c = lang === "c";
  const psize = mut === "sizeofParam" ? `(size_t)${n * 4}` : "sizeof(a)";
  const asize = mut === "arrayIsPointer" ? "sizeof(&arr[0])" : "sizeof(arr)";
  const body = mut === "copied"
    ? [`    int b[${n}];`, `    for (int k = 0; k < ${n}; k++) b[k] = a[k];`, `    b[${p.i}] += ${p.d};`, "    (void)b;"]
    : [`    a[${p.i}] += ${p.d};`];
  return [
    c ? "#include <stdio.h>" : "#include <iostream>\n#include <cstddef>",
    "void f(int *a) {",
    ...body,
    c ? `    printf("psize=%zu\\n", ${psize});` : `    std::cout << "psize=" << ${psize} << std::endl;`,
    "}",
    c ? "int main(void) {" : "int main() {",
    `    int arr[${n}] = {${p.vals.join(", ")}};`,
    c ? `    printf("asize=%zu\\n", ${asize});` : `    std::cout << "asize=" << ${asize} << std::endl;`,
    "    f(arr);",
    c
      ? `    printf("%d %d %d\\n", arr[${p.i}], *(arr + ${p.j}), ${p.i}[arr]);`
      : `    std::cout << arr[${p.i}] << " " << *(arr + ${p.j}) << " " << ${p.i}[arr] << std::endl;`,
    "    return 0;",
    "}",
  ].join("\n");
}

const LANGS: Lang[] = ["c", "cpp"];

export const template: Template = {
  id: "tpl-array-decay",
  version: "1",
  nodeIds: ["lang.memory.arrays-vs-pointers"],
  type: "output",
  subconcepts: ["array-decay", "sizeof-array-vs-pointer", "a-i-equals-star-a-plus-i", "array-param-is-pointer"],
  languages: LANGS,
  seeds: 160,
  generate(seed) {
    const r = prng(seed + 3535);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const n = { easy: 3, medium: 4, hard: 5, exam_plus: 6 }[difficulty];
    if (n * 4 === 8) return null; // the array size must differ from a pointer's size
    const vals = Array.from({ length: n }, () => r.int(1, 30));
    const i = r.int(0, n - 1), j = r.int(0, n - 1), d = r.int(2, 9);
    if (i === j) return null; // *(arr + j) should name a different element from arr[i]
    const p: P = { vals, i, j, d };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["sizeof(arr)", "sizeof-array-vs-pointer"], ["sizeof(a)", "array-param-is-pointer"], ["f(arr)", "array-decay"], [`${i}[arr]`, "a-i-equals-star-a-plus-i"], ["*(arr +", "a-i-equals-star-a-plus-i"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, p, mm)]));
    return {
      params: p,
      stem: `On a 64-bit system with 4-byte int, the array {${vals.join(", ")}} is declared in main, its size printed, and it is passed to f(int *a), which adds ${d} to a[${i}] and prints sizeof(a). main then prints arr[${i}], *(arr + ${j}) and ${i}[arr]. What is printed?`,
      difficulty,
      watchedVars: ["arr", "a"],
      code,
      lineTags,
      mutations: [
        { tag: "sizeof-confused", whyWrong: `This output prints the array's size inside f. There a is only a pointer, so sizeof(a) is 8, not ${n * 4}.`, code: mut("sizeofParam") },
        { tag: "array-param-copied", whyWrong: `This output leaves the caller's array unchanged. Passing an array passes a pointer to its first element, so f's write to a[${i}] changes arr[${i}].`, code: mut("copied") },
        { tag: "array-pointer-same", whyWrong: `This output treats arr as a pointer in main. In its own scope an array is not a pointer: sizeof(arr) is the whole array, ${n} Ã— 4 = ${n * 4}.`, code: mut("arrayIsPointer") },
      ],
      explain: (answer) => `sizeof(arr) in main = ${n} Ã— 4 = ${n * 4}. In f the parameter is a pointer, so sizeof(a) = 8, and a[${i}] += ${d} changes the caller's element. arr[${i}] and ${i}[arr] are the same element (a[i] means *(a + i)), and *(arr + ${j}) is arr[${j}]. Output:\n${answer}`,
    };
  },
};
