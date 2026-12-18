/**
 * Output questions on rotating a square matrix 90° clockwise in place: transpose by swapping the upper triangle
 * only (j > i), then reverse each row. Rows are printed separated by " / ". Wrong options are executed
 * mutations: every (i, j) pair swapped (so the transpose undoes itself), transpose only, columns reversed
 * instead of rows (that is the anticlockwise rotation).
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "doubleSwap" | "transposeOnly" | "anticlockwise";

function cLike(lang: Lang, m: number[][], mut: Mut): string {
  const n = m.length;
  const ind = lang === "java" ? "        " : "    ";
  const decl = lang === "java" ? `int[][] a = {${m.map((r) => `{${r.join(", ")}}`).join(", ")}};` : `int a[${n}][${n}] = {${m.map((r) => `{${r.join(", ")}}`).join(", ")}};`;
  const second = mut === "transposeOnly" ? [] : mut === "anticlockwise"
    ? [`for (int j = 0; j < ${n}; j++) for (int lo = 0, hi = ${n - 1}; lo < hi; lo++, hi--) { int t = a[lo][j]; a[lo][j] = a[hi][j]; a[hi][j] = t; }`]
    : [`for (int i = 0; i < ${n}; i++) for (int lo = 0, hi = ${n - 1}; lo < hi; lo++, hi--) { int t = a[i][lo]; a[i][lo] = a[i][hi]; a[i][hi] = t; }`];
  const pr = lang === "c"
    ? `for (int i = 0; i < ${n}; i++) for (int j = 0; j < ${n}; j++) printf("%s%d", j ? " " : (i ? " / " : ""), a[i][j]);\n${ind}printf("\\n");`
    : lang === "cpp"
      ? `for (int i = 0; i < ${n}; i++) for (int j = 0; j < ${n}; j++) std::cout << (j ? " " : (i ? " / " : "")) << a[i][j];\n${ind}std::cout << std::endl;`
      : `StringBuilder s = new StringBuilder();\n${ind}for (int i = 0; i < ${n}; i++) for (int j = 0; j < ${n}; j++) s.append(j > 0 ? " " : (i > 0 ? " / " : "")).append(a[i][j]);\n${ind}System.out.println(s);`;
  const body = [
    decl,
    `for (int i = 0; i < ${n}; i++) for (int j = ${mut === "doubleSwap" ? "0" : "i + 1"}; j < ${n}; j++) { int t = a[i][j]; a[i][j] = a[j][i]; a[j][i] = t; }`,
    ...second,
    pr,
  ].map((l) => ind + l).join("\n");
  return lang === "c" ? C_MAIN(body) : lang === "cpp" ? CPP_MAIN(body) : JAVA_MAIN(body);
}

function python(m: number[][], mut: Mut): string {
  const n = m.length;
  return [
    `a = [${m.map((r) => `[${r.join(", ")}]`).join(", ")}]`,
    `n = ${n}`,
    "for i in range(n):",
    `    for j in range(${mut === "doubleSwap" ? "0" : "i + 1"}, n):`,
    "        a[i][j], a[j][i] = a[j][i], a[i][j]",
    ...(mut === "transposeOnly" ? [] : mut === "anticlockwise"
      ? ["for j in range(n):", "    col = [a[i][j] for i in range(n)][::-1]", "    for i in range(n):", "        a[i][j] = col[i]"]
      : ["for row in a:", "    row.reverse()"]),
    'print(" / ".join(" ".join(map(str, row)) for row in a))',
  ].join("\n");
}

function program(lang: Lang, m: number[][], mut: Mut): string {
  return lang === "python" ? python(m, mut) : cLike(lang, m, mut);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-rotate90",
  version: "1",
  nodeIds: ["ds.matrix.transpose-rotate"],
  type: "output",
  subconcepts: ["transpose-in-place", "rotate-90-clockwise", "swap-upper-triangle-only"],
  languages: LANGS,
  seeds: 80,
  generate(seed) {
    const r = prng(seed + 9517);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const n = difficulty === "easy" || difficulty === "medium" ? 3 : 4;
    const vals = r.shuffle(Array.from({ length: 30 }, (_, i) => i + 1)).slice(0, n * n);
    const m = Array.from({ length: n }, (_, i) => vals.slice(i * n, i * n + n));
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, m, null);
      lineTags[l] = tagLines(code[l]!, [["j = i + 1", "swap-upper-triangle-only"], ["range(i + 1, n)", "swap-upper-triangle-only"], ["a[j][i]", "transpose-in-place"], ["lo < hi", "rotate-90-clockwise"], ["row.reverse()", "rotate-90-clockwise"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, m, mm)]));
    return {
      params: { m },
      stem: `The ${n}×${n} matrix with rows ${m.map((row) => row.join(" ")).join(" / ")} is rotated 90° clockwise in place: transpose (swap a[i][j] with a[j][i] for j > i), then reverse each row. What is printed (rows separated by /)?`,
      difficulty,
      watchedVars: ["a"],
      code,
      lineTags,
      mutations: [
        { tag: "transpose-double-swap", whyWrong: "This output swaps every (i, j) pair, so each pair is swapped twice and the transpose undoes itself; only the row reversal is left. Transposing in place swaps the upper triangle only (j > i).", code: mut("doubleSwap") },
        { tag: "rotate-transpose-confused", whyWrong: "This is just the transpose. A 90° clockwise rotation also reverses each row after transposing.", code: mut("transposeOnly") },
        { tag: "rotate-transpose-confused", whyWrong: "This output reverses each column after transposing, which rotates 90° ANTICLOCKWISE. Clockwise reverses each row.", code: mut("anticlockwise") },
      ],
      explain: (answer) => "After the transpose, row i holds the old column i; reversing each row then gives the clockwise rotation (the old first column becomes the new first row, read bottom-up). Output: " + answer,
    };
  },
};
