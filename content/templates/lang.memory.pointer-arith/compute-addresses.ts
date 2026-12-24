/**
 * Compute questions on pointer arithmetic with 4-byte ints: an int array starts at address B, p = &a[i] and
 * q = &a[j]. The program prints the address in p, the address in p + k and q − p. Wrong options are executed
 * formula mutations: p + k and q − p counted in bytes, q − p counted inclusively, and 8-byte elements.
 */
import { formulaTemplate } from "@/lib/templates/kit";

export const template = formulaTemplate({
  id: "tpl-pointer-addresses",
  nodeIds: ["lang.memory.pointer-arith"],
  type: "compute",
  subconcepts: ["pointer-plus-int-scaled", "pointer-difference"],
  salt: 7907,
  languages: ["cpp"],
  build(r, difficulty) {
    const B = 4 * r.int(250, 4000);
    const i = r.int(0, { easy: 4, medium: 10, hard: 50, exam_plus: 200 }[difficulty]);
    const k = r.int(1, { easy: 3, medium: 8, hard: 20, exam_plus: 60 }[difficulty]);
    const j = i + r.int(2, { easy: 5, medium: 12, hard: 40, exam_plus: 150 }[difficulty]);
    return {
      params: { B, i, j, k },
      vars: [["B", B], ["i", i], ["j", j], ["k", k]],
      outs: [["p", "B + 4 * i"], ["pk", "B + 4 * (i + k)"], ["qMinusP", "j - i"]],
      stem: `In C/C++, int a[] starts at address ${B} and an int takes 4 bytes. With int *p = &a[${i}] and int *q = &a[${j}], the program prints the address held by p, the address held by p + ${k}, and the value of q − p. What is printed?`,
      explain: (answer) => `Pointer arithmetic counts elements: p + k moves k·sizeof(int) = 4k bytes, and q − p is the number of elements between them, ${j} − ${i}. Output: ${answer}`,
      lineTags: [["B + 4 * (i + k)", "pointer-plus-int-scaled"], ["j - i", "pointer-difference"]],
      mutations: [
        { tag: "pointer-byte-arith", whyWrong: "This output adds k bytes and gives q − p in bytes. Both are scaled by the element size: p + k moves k elements, and q − p counts elements.", outs: [["p", "B + 4 * i"], ["pk", "B + 4 * i + k"], ["qMinusP", "4 * (j - i)"]] },
        { tag: "address-off-by-one", whyWrong: "This output counts both ends. q − p is the number of steps from a[i] to a[j]: j − i, not j − i + 1.", outs: [["p", "B + 4 * i"], ["pk", "B + 4 * (i + k)"], ["qMinusP", "j - i + 1"]] },
        { tag: "sizeof-confused", whyWrong: "This output uses 8 bytes per element (the size of a pointer). The elements are ints of 4 bytes.", outs: [["p", "B + 8 * i"], ["pk", "B + 8 * (i + k)"], ["qMinusP", "j - i"]] },
      ],
    };
  },
});
