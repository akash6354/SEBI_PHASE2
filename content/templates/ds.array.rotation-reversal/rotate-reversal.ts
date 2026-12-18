/**
 * Output questions on left rotation by d using three reversals: d %= n, reverse a[0..d−1], reverse a[d..n−1],
 * reverse the whole array. Wrong options are executed mutations: the full reversal done first (that rotates
 * right), the final full reversal missing, a reverse loop that swaps across the whole segment (each pair is
 * swapped twice, so nothing changes).
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "rightOrder" | "missingFinal" | "swapTwice";

function calls(mut: Mut): string[] {
  if (mut === "rightOrder") return ["rev(a, 0, n - 1)", "rev(a, 0, d - 1)", "rev(a, d, n - 1)"];
  if (mut === "missingFinal") return ["rev(a, 0, d - 1)", "rev(a, d, n - 1)"];
  return ["rev(a, 0, d - 1)", "rev(a, d, n - 1)", "rev(a, 0, n - 1)"];
}

function cLike(lang: Lang, a: number[], d: number, mut: Mut): string {
  const ind = lang === "java" ? "        " : "    ";
  const st = lang === "java" ? "static " : "";
  const arr = lang === "java" ? "int[] a" : "int a[]";
  const loop = mut === "swapTwice"
    ? "for (int t = 0; t <= hi - lo; t++) { int x = a[lo + t]; a[lo + t] = a[hi - t]; a[hi - t] = x; }"
    : "while (lo < hi) { int x = a[lo]; a[lo] = a[hi]; a[hi] = x; lo++; hi--; }";
  const fn = `${lang === "java" ? "    " : ""}${st}void rev(${arr}, int lo, int hi) {\n${lang === "java" ? "        " : "    "}${loop}\n${lang === "java" ? "    " : ""}}`;
  const pr = lang === "c"
    ? 'for (int i = 0; i < n; i++) printf(i ? " %d" : "%d", a[i]);\n' + ind + 'printf("\\n");'
    : lang === "cpp"
      ? 'for (int i = 0; i < n; i++) std::cout << (i ? " " : "") << a[i];\n' + ind + "std::cout << std::endl;"
      : 'StringBuilder s = new StringBuilder();\n' + ind + 'for (int i = 0; i < n; i++) s.append(i > 0 ? " " : "").append(a[i]);\n' + ind + "System.out.println(s);";
  const body = [
    lang === "java" ? `int[] a = {${a.join(", ")}};` : `int a[] = {${a.join(", ")}};`,
    `int n = ${a.length}, d = ${d};`,
    "d %= n;",
    ...calls(mut).map((c) => c + ";"),
    pr,
  ].map((l) => ind + l).join("\n");
  if (lang === "java") return JAVA_MAIN(body, fn);
  return lang === "c" ? C_MAIN(body, fn) : CPP_MAIN(body, fn);
}

function python(a: number[], d: number, mut: Mut): string {
  const loop = mut === "swapTwice"
    ? ["    for t in range(hi - lo + 1):", "        a[lo + t], a[hi - t] = a[hi - t], a[lo + t]"]
    : ["    while lo < hi:", "        a[lo], a[hi] = a[hi], a[lo]", "        lo, hi = lo + 1, hi - 1"];
  return ["def rev(a, lo, hi):", ...loop, `a = [${a.join(", ")}]`, `n, d = ${a.length}, ${d}`, "d %= n", ...calls(mut), "print(*a)"].join("\n");
}

function program(lang: Lang, a: number[], d: number, mut: Mut): string {
  return lang === "python" ? python(a, d, mut) : cLike(lang, a, d, mut);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-rotate-reversal",
  version: "1",
  nodeIds: ["ds.array.rotation-reversal"],
  type: "output",
  subconcepts: ["reverse-in-place", "rotate-left-right", "rotation-by-reversal", "rotate-mod-n"],
  languages: LANGS,
  seeds: 100,
  generate(seed) {
    const r = prng(seed + 8642);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const n = { easy: 5, medium: 6, hard: 7, exam_plus: 8 }[difficulty];
    const a = r.shuffle(Array.from({ length: 20 }, (_, i) => i + 1)).slice(0, n);
    const dd = r.int(1, n - 1);
    if (2 * dd === n) return null; // left and right rotation would coincide
    const d = difficulty === "hard" || difficulty === "exam_plus" ? dd + n : dd;
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, a, d, null);
      lineTags[l] = tagLines(code[l]!, [["d %= n", "rotate-mod-n"], ["rev(a, 0, d - 1)", "rotation-by-reversal"], ["rev(a, 0, n - 1)", "rotate-left-right"], ["lo < hi", "reverse-in-place"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, a, d, mm)]));
    return {
      params: { a, d },
      stem: `a = [${a.join(", ")}] is rotated LEFT by d = ${d} using reversals: d %= n, reverse the first d, reverse the rest, reverse the whole array. What is printed?`,
      difficulty,
      watchedVars: ["a", "lo", "hi"],
      code,
      lineTags,
      mutations: [
        { tag: "rotate-direction-confused", whyWrong: "This output reverses the whole array first, which rotates RIGHT by d. Left rotation reverses the two parts first and the whole array last.", code: mut("rightOrder") },
        { tag: "rotation-step-missing", whyWrong: "This output stops after reversing the two parts. The final full reversal is what puts the parts in rotated order.", code: mut("missingFinal") },
        { tag: "reverse-swap-wrong", whyWrong: "This output swaps across the whole segment, so every pair is swapped twice and nothing changes. Reversal stops at the middle (lo < hi).", code: mut("swapTwice") },
      ],
      explain: (answer) => `d %= n gives ${d % n}. Reversing the first ${d % n} and the remaining ${n - (d % n)} elements, then the whole array, moves the first ${d % n} elements to the end. Output: ${answer}`,
    };
  },
};
