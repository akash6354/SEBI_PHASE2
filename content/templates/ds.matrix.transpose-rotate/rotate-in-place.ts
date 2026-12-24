/**
 * Trace questions on rotating an n×n matrix 90° clockwise in place: transpose by swapping only the upper triangle
 * (j > i), then reverse every row by swapping j with n − 1 − j for j < n/2. The program prints the rows. Wrong
 * options are executed mutations: the transpose swapping every pair twice, the columns reversed instead of the
 * rows (anticlockwise), and the row reversal running over the whole row (undoing itself).
 */
import { javaProg, programTemplate } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type P = { n: number; start: number };

function program(lang: Lang, p: P, mut: string | null): string {
  const jStart = mut === "doubleSwap" ? "0" : "i + 1";
  const revLimit = mut === "fullReverse" ? "n" : "n / 2";
  if (lang === "python") {
    const pyRev = mut === "fullReverse" ? "n" : "n // 2";
    return [
      `n = ${p.n}`,
      `m = [[${p.start} + i * n + j for j in range(n)] for i in range(n)]`,
      "for i in range(n):",
      `    for j in range(${jStart === "0" ? "0" : "i + 1"}, n):`,
      "        m[i][j], m[j][i] = m[j][i], m[i][j]",
      ...(mut === "columns"
        ? ["for j in range(n):", "    for i in range(n // 2):", "        m[i][j], m[n - 1 - i][j] = m[n - 1 - i][j], m[i][j]"]
        : ["for i in range(n):", `    for j in range(${pyRev}):`, "        m[i][j], m[i][n - 1 - j] = m[i][n - 1 - j], m[i][j]"]),
      'print(" / ".join(" ".join(str(x) for x in row) for row in m))',
    ].join("\n");
  }
  return javaProg([
    `int n = ${p.n};`,
    "int[][] m = new int[n][n];",
    `for (int i = 0; i < n; i++) for (int j = 0; j < n; j++) m[i][j] = ${p.start} + i * n + j;`,
    "for (int i = 0; i < n; i++) {",
    `    for (int j = ${jStart}; j < n; j++) { int t = m[i][j]; m[i][j] = m[j][i]; m[j][i] = t; }`,
    "}",
    ...(mut === "columns"
      ? ["for (int j = 0; j < n; j++) {", "    for (int i = 0; i < n / 2; i++) { int t = m[i][j]; m[i][j] = m[n - 1 - i][j]; m[n - 1 - i][j] = t; }", "}"]
      : ["for (int i = 0; i < n; i++) {", `    for (int j = 0; j < ${revLimit}; j++) { int t = m[i][j]; m[i][j] = m[i][n - 1 - j]; m[i][n - 1 - j] = t; }`, "}"]),
    "StringBuilder sb = new StringBuilder();",
    'for (int i = 0; i < n; i++) { if (i > 0) sb.append(" / "); for (int j = 0; j < n; j++) sb.append(j > 0 ? " " : "").append(m[i][j]); }',
    "System.out.println(sb);",
  ]);
}

export const template = programTemplate<P>({
  id: "tpl-rotate-in-place",
  nodeIds: ["ds.matrix.transpose-rotate"],
  type: "trace",
  subconcepts: ["transpose-in-place", "rotate-90-clockwise", "swap-upper-triangle-only"],
  languages: ["java", "python"],
  salt: 6577,
  build(r, difficulty) {
    return { n: { easy: 3, medium: 3, hard: 4, exam_plus: 4 }[difficulty], start: r.int(1, 20) };
  },
  program,
  stem: (p) => `An ${p.n}×${p.n} matrix holds ${p.start}, ${p.start + 1}, … in row-major order. It is rotated 90° clockwise in place: transpose (swap m[i][j] and m[j][i] for j > i), then reverse each row. The program prints the rows separated by " / ". What is printed?`,
  watchedVars: ["m"],
  lineTags: [["i + 1", "swap-upper-triangle-only"], ["n - 1 - j", "rotate-90-clockwise"]],
  mutations: () => [
    { mut: "doubleSwap", tag: "transpose-double-swap", whyWrong: "This output swaps every (i, j) pair twice, which undoes the transpose. Only the upper triangle (j > i) is swapped." },
    { mut: "columns", tag: "rotate-transpose-confused", whyWrong: "This output reverses the columns after transposing, which rotates ANTICLOCKWISE. Clockwise needs each row reversed." },
    { mut: "fullReverse", tag: "reverse-swap-wrong", whyWrong: "This output runs the row reversal across the whole row, swapping each pair twice and undoing it. Reversal stops at the middle (j < n/2)." },
  ],
  explain: (_p, answer) => `Transpose turns rows into columns; reversing each row then puts the first column (bottom-to-top) into the first row — a clockwise turn. Output: ${answer}`,
});
