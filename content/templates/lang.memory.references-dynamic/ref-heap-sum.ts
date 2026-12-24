/**
 * Trace questions on C++ references and new[]: bump(int& r) changes the caller's variable, a heap array of n ints
 * is filled with i * i and summed, a pointer is advanced by k and dereferenced, and the array is released with
 * delete[]. Wrong options are executed mutations: the reference treated as a copy, the sum loop stopping one
 * element early, and the pointer read before it was advanced.
 */
import { cppProg, programTemplate } from "@/lib/templates/kit";

type P = { x: number; add: number; n: number; k: number };

function program(_lang: string, p: P, mut: string | null): string {
  const extra = mut === "byValue" ? "void bump(int r, int d) { r += d; (void) r; }" : "void bump(int& r, int d) { r += d; }";
  return cppProg([
    `int x = ${p.x};`,
    `bump(x, ${p.add});`,
    `int n = ${p.n};`,
    "int* arr = new int[n];",
    "for (int i = 0; i < n; i++) arr[i] = i * i;",
    "long sum = 0;",
    `for (int i = 0; i < ${mut === "shortLoop" ? "n - 1" : "n"}; i++) sum += arr[i];`,
    "int* q = arr;",
    ...(mut === "notMoved" ? [`int seen = *q;`, `q += ${p.k};`] : [`q += ${p.k};`, "int seen = *q;"]),
    "delete[] arr;",
    'std::cout << x << " " << sum << " " << seen << std::endl;',
  ], extra);
}

export const template = programTemplate<P>({
  id: "tpl-ref-heap-sum",
  nodeIds: ["lang.memory.references-dynamic"],
  type: "trace",
  subconcepts: ["cpp-reference-alias", "new-delete"],
  languages: ["cpp"],
  salt: 4157,
  build(r, difficulty) {
    const n = { easy: 4, medium: 5, hard: 7, exam_plus: 9 }[difficulty];
    return { x: r.int(1, 20), add: r.int(2, 9), n, k: r.int(1, n - 1) };
  },
  program,
  stem: (p) => `int x = ${p.x}; bump(x, ${p.add}) with void bump(int& r, int d) { r += d; }. Then int* arr = new int[${p.n}] is filled with arr[i] = i * i and summed; int* q = arr; q += ${p.k}; seen = *q; and delete[] arr releases it. The program prints x, the sum and seen. What is printed?`,
  watchedVars: ["x", "sum", "q"],
  lineTags: [["int& r", "cpp-reference-alias"], ["new int[n]", "new-delete"]],
  mutations: (p) => [
    { mut: "byValue", tag: "reference-copy-assumed", whyWrong: `This output leaves x unchanged, as if bump got a copy. r is a reference: another name for x, so x becomes ${p.x + p.add}.` },
    { mut: "shortLoop", tag: "dynamic-array-miscount", whyWrong: `This output stops the sum one element early. The array has ${p.n} elements, indices 0 … ${p.n - 1}.` },
    { mut: "notMoved", tag: "pointer-deref-off", whyWrong: `This output reads *q before moving it. After q += ${p.k}, q points at arr[${p.k}] = ${p.k * p.k}.` },
  ],
  explain: (p, answer) => `A reference parameter aliases the argument. The heap array holds 0, 1, 4, …, (${p.n} − 1)²; q += ${p.k} points at arr[${p.k}]. new[] is paired with delete[]. Output: ${answer}`,
});
