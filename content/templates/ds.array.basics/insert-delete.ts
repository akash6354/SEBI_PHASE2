/**
 * Output questions on insertion and deletion in a fixed-capacity array. x is inserted at index k (elements
 * shifted right starting from the END), then the element at index d is deleted (elements shifted left); the
 * slot freed at the end keeps its old value. The program prints size, the live elements, and the whole buffer.
 * Wrong options are executed mutations: right shift started from the front, insert that overwrites without
 * shifting, freed slot cleared to 0.
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type P = { cap: number; init: number[]; k: number; x: number; d: number };
type Mut = null | "shiftFront" | "overwrite" | "clearFreed";

function cLike(lang: Lang, p: P, mut: Mut): string {
  const ind = lang === "java" ? "        " : "    ";
  const insert = mut === "overwrite"
    ? [`a[${p.k}] = ${p.x};`]
    : mut === "shiftFront"
      ? [`for (int i = ${p.k}; i < n; i++) a[i + 1] = a[i];`, `a[${p.k}] = ${p.x};`, "n++;"]
      : [`for (int i = n - 1; i >= ${p.k}; i--) a[i + 1] = a[i];`, `a[${p.k}] = ${p.x};`, "n++;"];
  const del = [`for (int i = ${p.d}; i < n - 1; i++) a[i] = a[i + 1];`, "n--;", ...(mut === "clearFreed" ? ["a[n] = 0;"] : [])];
  const pr = lang === "c"
    ? `printf("size=%d a=", n); for (int i = 0; i < n; i++) printf(i ? ",%d" : "%d", a[i]); printf(" buf="); for (int i = 0; i < ${p.cap}; i++) printf(i ? ",%d" : "%d", a[i]); printf("\\n");`
    : lang === "cpp"
      ? `std::cout << "size=" << n << " a="; for (int i = 0; i < n; i++) std::cout << (i ? "," : "") << a[i]; std::cout << " buf="; for (int i = 0; i < ${p.cap}; i++) std::cout << (i ? "," : "") << a[i]; std::cout << std::endl;`
      : `StringBuilder s = new StringBuilder("size=" + n + " a="); for (int i = 0; i < n; i++) s.append(i > 0 ? "," : "").append(a[i]); s.append(" buf="); for (int i = 0; i < ${p.cap}; i++) s.append(i > 0 ? "," : "").append(a[i]); System.out.println(s);`;
  const buf = [...p.init, ...Array(p.cap - p.init.length).fill(0)];
  const lines = [lang === "java" ? `int[] a = {${buf.join(", ")}};` : `int a[${p.cap}] = {${buf.join(", ")}};`, `int n = ${p.init.length};`, ...insert, ...del, pr];
  const body = lines.map((l) => ind + l).join("\n");
  return lang === "c" ? C_MAIN(body) : lang === "cpp" ? CPP_MAIN(body) : JAVA_MAIN(body);
}

function python(p: P, mut: Mut): string {
  const buf = [...p.init, ...Array(p.cap - p.init.length).fill(0)];
  const insert = mut === "overwrite"
    ? [`a[${p.k}] = ${p.x}`]
    : mut === "shiftFront"
      ? [`for i in range(${p.k}, n):`, "    a[i + 1] = a[i]", `a[${p.k}] = ${p.x}`, "n += 1"]
      : [`for i in range(n - 1, ${p.k - 1}, -1):`, "    a[i + 1] = a[i]", `a[${p.k}] = ${p.x}`, "n += 1"];
  return [
    `a = [${buf.join(", ")}]`,
    `n = ${p.init.length}`,
    ...insert,
    `for i in range(${p.d}, n - 1):`,
    "    a[i] = a[i + 1]",
    "n -= 1",
    ...(mut === "clearFreed" ? ["a[n] = 0"] : []),
    'print(f"size={n} a=" + ",".join(map(str, a[:n])) + " buf=" + ",".join(map(str, a)))',
  ].join("\n");
}

function program(lang: Lang, p: P, mut: Mut): string {
  return lang === "python" ? python(p, mut) : cLike(lang, p, mut);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-array-insert-delete",
  version: "1",
  nodeIds: ["ds.array.basics"],
  type: "output",
  subconcepts: ["array-insert-shift-right", "array-delete-shift-left", "array-capacity-vs-size"],
  languages: LANGS,
  seeds: 100,
  generate(seed) {
    const r = prng(seed + 3030);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const len = { easy: 4, medium: 5, hard: 6, exam_plus: 6 }[difficulty];
    const cap = len + 2;
    const init = r.shuffle(Array.from({ length: 30 }, (_, i) => i + 1)).slice(0, len);
    const k = r.int(0, len - 2);
    const d = r.int(0, len - 1);
    const p: P = { cap, init, k, x: r.int(50, 99), d };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["i = n - 1", "array-insert-shift-right"], ["range(n - 1", "array-insert-shift-right"], ["a[i] = a[i + 1]", "array-delete-shift-left"], ["buf", "array-capacity-vs-size"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, p, mm)]));
    return {
      params: p,
      stem: `An array of capacity ${cap} holds ${init.length} elements: ${init.join(", ")} (the rest are 0). ${p.x} is inserted at index ${k} by shifting right, then the element at index ${d} is deleted by shifting left. The program prints the size, the live elements, and the whole buffer. What is printed?`,
      difficulty,
      watchedVars: ["n", "a"],
      code,
      lineTags,
      mutations: [
        { tag: "array-shift-direction", whyWrong: "This output shifts right starting from the front, so a[k] is copied into every later slot. Shifting right must start at the last element and move backwards.", code: mut("shiftFront") },
        { tag: "array-insert-overwrite", whyWrong: "This output writes the new value into index k without shifting, overwriting the element that was there. Insertion first moves elements k … n−1 one place right.", code: mut("overwrite") },
        { tag: "array-capacity-confused", whyWrong: "This output clears the slot freed by the delete. Shifting left only reduces size; the old value stays in the buffer after the last live element.", code: mut("clearFreed") },
      ],
      explain: (answer) => "Insert: move a[n−1] … a[k] one step right (from the end), write x at k, size + 1. Delete: move a[d+1] … a[n−1] one step left, size − 1; the last buffer slot keeps its old value. Output: " + answer,
    };
  },
};
