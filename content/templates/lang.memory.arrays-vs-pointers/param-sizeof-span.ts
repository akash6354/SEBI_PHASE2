/**
 * Compute questions on arrays vs pointers in C++: a function receiving int* doubles the caller's elements (no
 * copy), sizeof(a) / sizeof(a[0]) counts elements in the array's own scope, and &a + 1 skips the whole array while
 * a + 1 skips one element. Wrong options are executed mutations: the function working on a copy, the count taken
 * through a pointer, and &a + 1 treated like a + 1.
 */
import { cppProg, programTemplate } from "@/lib/templates/kit";

type P = { a: number[]; i: number };

function program(_lang: string, p: P, mut: string | null): string {
  const n = p.a.length;
  const extra = mut === "copied"
    ? `void twice(const int* src, int n) { int local[${n}]; for (int i = 0; i < n; i++) local[i] = src[i] * 2; (void) local; }`
    : "void twice(int* a, int n) { for (int i = 0; i < n; i++) a[i] *= 2; }";
  return cppProg([
    `int a[] = {${p.a.join(", ")}};`,
    "int* p = a;",
    `twice(a, ${n});`,
    mut === "viaPointer" ? "size_t ps = sizeof(p); long count = (long) (ps / sizeof(int));" : "long count = (long) (sizeof(a) / sizeof(a[0]));",
    mut === "sameStep" ? "long span = (char*) (a + 1) - (char*) a;" : "long span = (char*) (&a + 1) - (char*) a;",
    `std::cout << count << " " << span << " " << ${p.i}[a] << " " << *(p + ${p.i}) << std::endl;`,
  ], extra);
}

export const template = programTemplate<P>({
  id: "tpl-param-sizeof-span",
  nodeIds: ["lang.memory.arrays-vs-pointers"],
  type: "compute",
  subconcepts: ["array-param-is-pointer", "sizeof-array-vs-pointer", "array-decay", "a-i-equals-star-a-plus-i"],
  languages: ["cpp"],
  salt: 7349,
  build(r, difficulty) {
    const n = { easy: 3, medium: 4, hard: 5, exam_plus: 6 }[difficulty];
    if (n === 2) return null;
    const a = Array.from({ length: n }, () => r.int(1, 20));
    return { a, i: r.int(0, n - 1) };
  },
  program,
  stem: (p) => `int a[] = {${p.a.join(", ")}}; int* p = a; twice(a, ${p.a.length}) doubles each element through an int* parameter. The program prints sizeof(a) / sizeof(a[0]), the byte distance from a to &a + 1, ${p.i}[a] and *(p + ${p.i}) (int is 4 bytes, pointers 8). What is printed?`,
  watchedVars: ["a", "p"],
  lineTags: [["void twice(int* a", "array-param-is-pointer"], ["sizeof(a) / sizeof(a[0])", "sizeof-array-vs-pointer"], ["&a + 1", "array-decay"], ["[a]", "a-i-equals-star-a-plus-i"]],
  mutations: (p) => [
    { mut: "copied", tag: "array-param-copied", whyWrong: "This output leaves the caller's array unchanged, as if it were copied. An array argument decays to a pointer to its first element, so the function changes the caller's elements." },
    { mut: "viaPointer", tag: "sizeof-confused", whyWrong: `This output measures the pointer: sizeof(p) / sizeof(*p) = 8 / 4 = 2. In a's own scope, sizeof(a) is the whole array, ${4 * p.a.length} bytes.` },
    { mut: "sameStep", tag: "array-pointer-same", whyWrong: `This output treats &a + 1 like a + 1. &a points to the whole array, so +1 moves sizeof(a) = ${4 * p.a.length} bytes, not 4.` },
  ],
  explain: (p, answer) => `twice gets a pointer, so a's elements are doubled. sizeof(a) is ${4 * p.a.length} in a's scope; &a + 1 moves past the whole array. ${p.i}[a] means *(${p.i} + a), the same as *(p + ${p.i}). Output: ${answer}`,
});
