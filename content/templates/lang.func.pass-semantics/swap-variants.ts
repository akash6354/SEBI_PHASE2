/**
 * Output questions on which swap functions change the caller's data. swapVals(x, y) exchanges its own copies
 * (no effect outside); swapElems(arr, i, j) exchanges elements of the caller's array/list (visible); rebind(arr)
 * points its parameter at a new array (invisible to the caller). C++ also has swapRefs(int&, int&) (visible).
 * The answer comes from execution; wrong options print what each misreading predicts.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg, literal } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type P = { x: number; y: number; arr: number[]; i: number; j: number };

function program(lang: Lang, p: P): string {
  const show = p.arr.length;
  if (lang === "python") {
    return [
      "def swap_vals(a, b):",
      "    a, b = b, a",
      "def swap_elems(xs, i, j):",
      "    xs[i], xs[j] = xs[j], xs[i]",
      "def rebind(xs):",
      `    xs = [0] * ${show}`,
      `x, y = ${p.x}, ${p.y}`,
      `arr = [${p.arr.join(", ")}]`,
      "swap_vals(x, y)",
      `swap_elems(arr, ${p.i}, ${p.j})`,
      "rebind(arr)",
      "print(x, y, arr)",
    ].join("\n");
  }
  if (lang === "java") {
    const extra = [
      "    static void swapVals(int a, int b) { int t = a; a = b; b = t; }",
      "    static void swapElems(int[] xs, int i, int j) { int t = xs[i]; xs[i] = xs[j]; xs[j] = t; }",
      `    static void rebind(int[] xs) { xs = new int[${show}]; }`,
    ].join("\n");
    return javaProg([`int x = ${p.x}, y = ${p.y};`, `int[] arr = {${p.arr.join(", ")}};`, "swapVals(x, y);", `swapElems(arr, ${p.i}, ${p.j});`, "rebind(arr);", 'System.out.println(x + " " + y + " " + Arrays.toString(arr));'], extra, "import java.util.Arrays;");
  }
  const extra = [
    "void swapVals(int a, int b) { int t = a; a = b; b = t; (void)a; (void)b; }",
    "void swapElems(std::vector<int> &xs, int i, int j) { std::swap(xs[i], xs[j]); }",
    `void rebind(std::vector<int> xs) { xs = std::vector<int>(${show}, 0); (void)xs; }`,
    "void swapRefs(int &a, int &b) { int t = a; a = b; b = t; }",
    "std::string show(const std::vector<int> &v) { std::string s = \"[\"; for (std::size_t k = 0; k < v.size(); k++) s += (k ? \", \" : \"\") + std::to_string(v[k]); return s + \"]\"; }",
  ].join("\n");
  return cppProg([`int x = ${p.x}, y = ${p.y};`, `std::vector<int> arr = {${p.arr.join(", ")}};`, "swapVals(x, y);", `swapElems(arr, ${p.i}, ${p.j});`, "rebind(arr);", 'std::cout << x << " " << y << " " << show(arr);', "swapRefs(x, y);", 'std::cout << " | " << x << " " << y << std::endl;'], extra, "#include <iostream>\n#include <string>\n#include <utility>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-swap-variants",
  version: "1",
  nodeIds: ["lang.func.pass-semantics"],
  type: "output",
  subconcepts: ["swap-function", "pass-by-value", "java-pass-reference-value", "python-object-model", "pass-by-reference-cpp"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 5807);
    const difficulty = difficultyOf(seed);
    const n = { easy: 3, medium: 4, hard: 4, exam_plus: 5 }[difficulty];
    const arr = r.shuffle(Array.from({ length: 20 }, (_, k) => k + 1)).slice(0, n);
    const [i, j] = r.shuffle([...Array(n).keys()]).slice(0, 2);
    const p: P = { x: r.int(1, 9), y: r.int(10, 19), arr, i, j };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p);
      lineTags[l] = tagLines(code[l]!, [["swap_vals", "pass-by-value"], ["swapVals(int a", "pass-by-value"], ["xs[i], xs[j] = xs[j], xs[i]", "python-object-model"], ["swapElems(int[] xs", "java-pass-reference-value"], ["swapRefs(int &a", "pass-by-reference-cpp"], ["swap_elems(xs", "swap-function"]]);
    }
    const swapped = [...arr];
    [swapped[i], swapped[j]] = [swapped[j], swapped[i]];
    const L = (xs: number[]) => `[${xs.join(", ")}]`;
    // C++ finally calls swapRefs, which really swaps whatever x and y hold at that point
    const line = (l: Lang, xv: number, yv: number, a: number[]) => `${xv} ${yv} ${L(a)}${l === "cpp" ? ` | ${yv} ${xv}` : ""}`;
    const per = (f: (l: Lang) => string) => Object.fromEntries(LANGS3.map((l) => [l, literal(l, f(l))]));
    return {
      params: p,
      stem: `x = ${p.x}, y = ${p.y}, arr = [${arr.join(", ")}]. swapVals(x, y) swaps its parameters; swapElems(arr, ${i}, ${j}) swaps two elements of the array/list it receives; rebind(arr) assigns a new zero-filled array to its parameter. (C++ then also calls swapRefs(x, y), which takes int& parameters, and prints x and y again after " | ".) What is printed?`,
      difficulty,
      watchedVars: ["x", "y", "arr"],
      code,
      lineTags,
      mutations: [
        { tag: "pass-copy-shared", whyWrong: "This output lets swapVals swap the caller's variables. Plain int parameters are copies; swapping them changes nothing outside.", code: per((l) => line(l, p.y, p.x, swapped)) },
        { tag: "pass-mutation-invisible", whyWrong: "This output keeps arr unchanged after swapElems. The function receives (a reference to) the same array/list, so swapping its elements changes the caller's data.", code: per((l) => line(l, p.x, p.y, arr)) },
        { tag: "pass-rebind-visible", whyWrong: "This output lets rebind replace the caller's array. Assigning a new array to the parameter only re-points the local name (C++: the by-value vector copy).", code: per((l) => line(l, p.x, p.y, Array(n).fill(0))) },
      ],
      explain: (answer, lang) => `Copies of ints are swapped inside swapVals only; swapElems works on the caller's elements; rebind changes only its own parameter.${lang === "cpp" ? " swapRefs takes references, so it does swap x and y." : ""} Output: ${answer}`,
    };
  },
};
