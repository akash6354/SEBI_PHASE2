/**
 * Output questions on what a function can change in its caller. f(n, a) adds k to the int parameter n (a copy),
 * adds k to a[0] (writes through to the caller's array), then points a at a NEW array and writes a[1] = 99
 * (only the new array changes). C/C++ pass a pointer, Java an array reference, Python a list reference.
 * Wrong options are executed mutations: the int change made visible, the element write made invisible
 * (f works on a copy), the rebinding made visible (writes go to the caller's array).
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type P = { n: number; arr: number[]; k: number };
type Mut = null | "intShared" | "copyArray" | "rebindVisible";

function cFamily(lang: "c" | "cpp", p: P, mut: Mut): string {
  const nParam = mut === "intShared" ? "int *n" : "int n";
  const nUse = mut === "intShared" ? "*n" : "n";
  const fn = [
    `void f(${nParam}, int *a) {`,
    ...(mut === "copyArray" ? ["    int copy[3] = {a[0], a[1], a[2]};", "    a = copy;"] : []),
    `    ${nUse} += ${p.k};`,
    `    a[0] += ${p.k};`,
    ...(mut === "rebindVisible" ? ["    a[0] = 0; a[1] = 99; a[2] = 0;"] : ["    int other[3] = {0, 0, 0};", "    a = other;", "    a[1] = 99;"]),
    "}",
  ].join("\n");
  const pr = lang === "c" ? 'printf("n=%d arr=[%d, %d, %d]\\n", n, arr[0], arr[1], arr[2]);' : 'std::cout << "n=" << n << " arr=[" << arr[0] << ", " << arr[1] << ", " << arr[2] << "]" << std::endl;';
  const body = [`    int n = ${p.n};`, `    int arr[3] = {${p.arr.join(", ")}};`, `    f(${mut === "intShared" ? "&n" : "n"}, arr);`, `    ${pr}`].join("\n");
  return lang === "c" ? C_MAIN(body, fn) : CPP_MAIN(body, fn);
}

function java(p: P, mut: Mut): string {
  const fn = [
    `    static void f(${mut === "intShared" ? "int[] n" : "int n"}, int[] a) {`,
    ...(mut === "copyArray" ? ["        a = a.clone();"] : []),
    `        ${mut === "intShared" ? "n[0]" : "n"} += ${p.k};`,
    `        a[0] += ${p.k};`,
    ...(mut === "rebindVisible" ? ["        a[0] = 0; a[1] = 99; a[2] = 0;"] : ["        a = new int[]{0, 0, 0};", "        a[1] = 99;"]),
    "    }",
  ].join("\n");
  const body = mut === "intShared"
    ? [`        int[] n = {${p.n}};`, `        int[] arr = {${p.arr.join(", ")}};`, "        f(n, arr);", '        System.out.println("n=" + n[0] + " arr=" + java.util.Arrays.toString(arr));']
    : [`        int n = ${p.n};`, `        int[] arr = {${p.arr.join(", ")}};`, "        f(n, arr);", '        System.out.println("n=" + n + " arr=" + java.util.Arrays.toString(arr));'];
  return JAVA_MAIN(body.join("\n"), fn);
}

function python(p: P, mut: Mut): string {
  return [
    "def f(n, a):",
    ...(mut === "copyArray" ? ["    a = a[:]"] : []),
    `    ${mut === "intShared" ? "n[0]" : "n"} += ${p.k}`,
    `    a[0] += ${p.k}`,
    ...(mut === "rebindVisible" ? ["    a[0], a[1], a[2] = 0, 99, 0"] : ["    a = [0, 0, 0]", "    a[1] = 99"]),
    mut === "intShared" ? `n = [${p.n}]` : `n = ${p.n}`,
    `arr = [${p.arr.join(", ")}]`,
    "f(n, arr)",
    mut === "intShared" ? 'print(f"n={n[0]} arr={arr}")' : 'print(f"n={n} arr={arr}")',
  ].join("\n");
}

function program(lang: Lang, p: P, mut: Mut): string {
  return lang === "python" ? python(p, mut) : lang === "java" ? java(p, mut) : cFamily(lang, p, mut);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-param-effects",
  version: "1",
  nodeIds: ["lang.func.pass-semantics"],
  type: "output",
  subconcepts: ["pass-by-value", "pass-by-pointer", "java-pass-reference-value", "python-object-model"],
  languages: LANGS,
  seeds: 80,
  generate(seed) {
    const r = prng(seed + 1597);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const p: P = { n: r.int(1, 9), arr: [r.int(1, 9), r.int(1, 9), r.int(1, 9)], k: r.int(2, 9) };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [[`n += ${p.k}`, "pass-by-value"], [`a[0] += ${p.k}`, "pass-by-pointer"], ["a = ", "java-pass-reference-value"], ["a[1] = 99", "python-object-model"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, p, mm)]));
    return {
      params: p,
      stem: `n = ${p.n}, arr = [${p.arr.join(", ")}]. f(n, arr) adds ${p.k} to its n, adds ${p.k} to a[0], then makes a refer to a new array [0, 0, 0] and sets a[1] = 99. What does the caller print afterwards?`,
      difficulty,
      watchedVars: ["n", "a"],
      code,
      lineTags,
      mutations: [
        { tag: "pass-copy-shared", whyWrong: "This output changes the caller's n. An int argument is copied into the parameter, so adding to the parameter leaves the caller's variable alone.", code: mut("intShared") },
        { tag: "pass-mutation-invisible", whyWrong: "This output leaves the caller's array untouched. The parameter refers to the same array (a pointer/reference to it), so a[0] += k changes the caller's element.", code: mut("copyArray") },
        { tag: "pass-rebind-visible", whyWrong: "This output shows the new array in the caller. Making the parameter refer to a different array changes only the parameter; the caller still has its own array, so a[1] = 99 does not reach it.", code: mut("rebindVisible") },
      ],
      explain: (answer) => `n is copied, so the caller's n stays ${p.n}. a refers to the caller's array, so a[0] += ${p.k} changes it. After a is pointed at a new array, a[1] = 99 changes only that new array. Output: ${answer}`,
    };
  },
};
