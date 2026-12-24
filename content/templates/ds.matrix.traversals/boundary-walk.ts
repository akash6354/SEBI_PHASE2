/**
 * Trace questions on the boundary traversal of an R×C matrix (R, C ≥ 3) holding 1, 2, … row by row: top row left
 * to right, right column down, bottom row right to left, left column up, every corner once. Wrong options are
 * executed mutations: corners printed twice, the walk starting down the left column (anticlockwise), and the
 * boundary printed in plain row-major order.
 */
import { javaProg, programTemplate } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type P = { R: number; C: number };

function program(lang: Lang, p: P, mut: string | null): string {
  const py = lang === "python";
  // segments as (fixed, from, to, step) in index space
  type Seg = [string, string];
  let segs: Seg[];
  if (mut === "rowMajor") segs = [];
  else if (mut === "anticlockwise") {
    segs = py
      ? [["for i in range(R):", "    out.append(m[i][0])"], ["for j in range(1, C):", "    out.append(m[R - 1][j])"], ["for i in range(R - 2, -1, -1):", "    out.append(m[i][C - 1])"], ["for j in range(C - 2, 0, -1):", "    out.append(m[0][j])"]]
      : [["for (int i = 0; i < R; i++)", " add(sb, m[i][0]);"], ["for (int j = 1; j < C; j++)", " add(sb, m[R - 1][j]);"], ["for (int i = R - 2; i >= 0; i--)", " add(sb, m[i][C - 1]);"], ["for (int j = C - 2; j > 0; j--)", " add(sb, m[0][j]);"]];
  } else {
    const dup = mut === "cornersTwice";
    segs = py
      ? [["for j in range(C):", "    out.append(m[0][j])"], [`for i in range(${dup ? "0" : "1"}, R):`, "    out.append(m[i][C - 1])"], [`for j in range(C - ${dup ? "1" : "2"}, -1, -1):`, "    out.append(m[R - 1][j])"], [`for i in range(R - ${dup ? "1" : "2"}, ${dup ? "-1" : "0"}, -1):`, "    out.append(m[i][0])"]]
      : [["for (int j = 0; j < C; j++)", " add(sb, m[0][j]);"], [`for (int i = ${dup ? "0" : "1"}; i < R; i++)`, " add(sb, m[i][C - 1]);"], [`for (int j = C - ${dup ? "1" : "2"}; j >= 0; j--)`, " add(sb, m[R - 1][j]);"], [`for (int i = R - ${dup ? "1" : "2"}; i ${dup ? ">=" : ">"} 0; i--)`, " add(sb, m[i][0]);"]];
  }
  if (py) {
    return [
      `R, C = ${p.R}, ${p.C}`,
      "m = [[i * C + j + 1 for j in range(C)] for i in range(R)]",
      "out = []",
      ...(mut === "rowMajor"
        ? ["for i in range(R):", "    for j in range(C):", "        if i == 0 or i == R - 1 or j == 0 or j == C - 1:", "            out.append(m[i][j])"]
        : segs.flatMap(([a, b]) => [a, b])),
      'print(" ".join(str(x) for x in out))',
    ].join("\n");
  }
  return javaProg([
    `int R = ${p.R}, C = ${p.C};`,
    "int[][] m = new int[R][C];",
    "for (int i = 0; i < R; i++) for (int j = 0; j < C; j++) m[i][j] = i * C + j + 1;",
    "StringBuilder sb = new StringBuilder();",
    ...(mut === "rowMajor"
      ? ["for (int i = 0; i < R; i++) for (int j = 0; j < C; j++) if (i == 0 || i == R - 1 || j == 0 || j == C - 1) add(sb, m[i][j]);"]
      : segs.map(([a, b]) => a + b)),
    "System.out.println(sb);",
  ], '    static void add(StringBuilder sb, int x) { sb.append(sb.length() > 0 ? " " : "").append(x); }');
}

export const template = programTemplate<P>({
  id: "tpl-boundary-walk",
  nodeIds: ["ds.matrix.traversals"],
  type: "trace",
  subconcepts: ["boundary-traversal"],
  languages: ["java", "python"],
  salt: 4231,
  build(r, difficulty) {
    const R = r.int(3, { easy: 3, medium: 4, hard: 5, exam_plus: 6 }[difficulty]);
    let C = r.int(3, { easy: 4, medium: 5, hard: 5, exam_plus: 6 }[difficulty]);
    if (C === R && difficulty !== "easy") C += 1;
    return { R, C };
  },
  program,
  stem: (p) => `A ${p.R}×${p.C} matrix holds 1 … ${p.R * p.C} row by row. Its boundary is walked clockwise from the top-left corner: top row, right column, bottom row (right to left), left column (bottom to top), each element once. What does the program print?`,
  watchedVars: ["out"],
  lineTags: [["m[0][j]", "boundary-traversal"]],
  mutations: () => [
    { mut: "cornersTwice", tag: "spiral-repeat", whyWrong: "This output prints the corners twice: each side starts at the corner where the previous side ended. Each side after the first starts one step in." },
    { mut: "anticlockwise", tag: "spiral-direction", whyWrong: "This output goes down the left column first (anticlockwise). The clockwise walk starts along the top row." },
    { mut: "rowMajor", tag: "spiral-is-rowwise", whyWrong: "This output lists the boundary elements in row-major order. A boundary walk follows the edge around the matrix." },
  ],
  explain: (p, answer) => `Top row (${p.C}), right column without its top (${p.R - 1}), bottom row without its right end (${p.C - 1}), left column without both ends (${p.R - 2}): ${2 * (p.R + p.C) - 4} elements. Output: ${answer}`,
});
