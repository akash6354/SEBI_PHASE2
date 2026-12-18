/**
 * Output questions on spiral traversal of a rectangular matrix with top/bottom/left/right bounds: right along
 * top, down the right column, then (only if rows/columns remain) left along bottom and up the left column.
 * Wrong options are executed mutations: the two remaining-checks dropped (a middle row or column is printed
 * twice), plain row-major order, counter-clockwise direction, zig-zag (snake) rows.
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "noChecks" | "rowMajor" | "ccw" | "snake";

function steps(mut: Mut): string[] {
  if (mut === "rowMajor") return ["for (int i = 0; i < R; i++) for (int j = 0; j < C; j++) out(a[i][j]);"];
  if (mut === "snake") return ["for (int i = 0; i < R; i++) for (int j = 0; j < C; j++) out(a[i][i % 2 == 0 ? j : C - 1 - j]);"];
  if (mut === "ccw") {
    return [
      "int top = 0, bottom = R - 1, left = 0, right = C - 1;",
      "while (top <= bottom && left <= right) {",
      "    for (int i = top; i <= bottom; i++) out(a[i][left]);",
      "    left++;",
      "    for (int j = left; j <= right; j++) out(a[bottom][j]);",
      "    bottom--;",
      "    if (left <= right) { for (int i = bottom; i >= top; i--) out(a[i][right]); right--; }",
      "    if (top <= bottom) { for (int j = right; j >= left; j--) out(a[top][j]); top++; }",
      "}",
    ];
  }
  const chk = mut !== "noChecks";
  return [
    "int top = 0, bottom = R - 1, left = 0, right = C - 1;",
    "while (top <= bottom && left <= right) {",
    "    for (int j = left; j <= right; j++) out(a[top][j]);",
    "    top++;",
    "    for (int i = top; i <= bottom; i++) out(a[i][right]);",
    "    right--;",
    `    ${chk ? "if (top <= bottom) " : ""}{ for (int j = right; j >= left; j--) out(a[bottom][j]); bottom--; }`,
    `    ${chk ? "if (left <= right) " : ""}{ for (int i = bottom; i >= top; i--) out(a[i][left]); left++; }`,
    "}",
  ];
}

function cLike(lang: Lang, m: number[][], mut: Mut): string {
  const R = m.length, C = m[0].length;
  const ind = lang === "java" ? "        " : "    ";
  const outFn = lang === "c" ? 'static const char *sep = "";\nvoid out(int v) { printf("%s%d", sep, v); sep = " "; }'
    : lang === "cpp" ? 'static const char *sep = "";\nvoid out(int v) { std::cout << sep << v; sep = " "; }'
      : '    static String sep = "";\n    static void out(int v) { System.out.print(sep + v); sep = " "; }';
  const decl = lang === "java" ? `int[][] a = {${m.map((r) => `{${r.join(", ")}}`).join(", ")}};` : `int a[${R}][${C}] = {${m.map((r) => `{${r.join(", ")}}`).join(", ")}};`;
  const body = [decl, `int R = ${R}, C = ${C};`, ...steps(mut), lang === "c" ? 'printf("\\n");' : lang === "cpp" ? "std::cout << std::endl;" : "System.out.println();"].map((l) => ind + l).join("\n");
  if (lang === "java") return JAVA_MAIN(body, outFn);
  return lang === "c" ? C_MAIN(body, outFn) : CPP_MAIN(body, outFn);
}

function python(m: number[][], mut: Mut): string {
  const lines: string[] = [`a = [${m.map((r) => `[${r.join(", ")}]`).join(", ")}]`, `R, C = ${m.length}, ${m[0].length}`, "out = []"];
  if (mut === "rowMajor") lines.push("for i in range(R):", "    for j in range(C):", "        out.append(a[i][j])");
  else if (mut === "snake") lines.push("for i in range(R):", "    for j in range(C):", "        out.append(a[i][j if i % 2 == 0 else C - 1 - j])");
  else if (mut === "ccw") {
    lines.push(
      "top, bottom, left, right = 0, R - 1, 0, C - 1",
      "while top <= bottom and left <= right:",
      "    for i in range(top, bottom + 1):", "        out.append(a[i][left])",
      "    left += 1",
      "    for j in range(left, right + 1):", "        out.append(a[bottom][j])",
      "    bottom -= 1",
      "    if left <= right:", "        for i in range(bottom, top - 1, -1):", "            out.append(a[i][right])", "        right -= 1",
      "    if top <= bottom:", "        for j in range(right, left - 1, -1):", "            out.append(a[top][j])", "        top += 1",
    );
  } else {
    const chk = mut !== "noChecks";
    lines.push(
      "top, bottom, left, right = 0, R - 1, 0, C - 1",
      "while top <= bottom and left <= right:",
      "    for j in range(left, right + 1):", "        out.append(a[top][j])",
      "    top += 1",
      "    for i in range(top, bottom + 1):", "        out.append(a[i][right])",
      "    right -= 1",
      ...(chk ? ["    if top <= bottom:", "        for j in range(right, left - 1, -1):", "            out.append(a[bottom][j])", "        bottom -= 1"]
        : ["    for j in range(right, left - 1, -1):", "        out.append(a[bottom][j])", "    bottom -= 1"]),
      ...(chk ? ["    if left <= right:", "        for i in range(bottom, top - 1, -1):", "            out.append(a[i][left])", "        left += 1"]
        : ["    for i in range(bottom, top - 1, -1):", "        out.append(a[i][left])", "    left += 1"]),
    );
  }
  lines.push("print(*out)");
  return lines.join("\n");
}

function program(lang: Lang, m: number[][], mut: Mut): string {
  return lang === "python" ? python(m, mut) : cLike(lang, m, mut);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-spiral",
  version: "1",
  nodeIds: ["ds.matrix.traversals"],
  type: "output",
  subconcepts: ["spiral-traversal", "boundary-traversal"],
  languages: LANGS,
  seeds: 80,
  generate(seed) {
    const r = prng(seed + 7539);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const [R, C] = { easy: [3, 3], medium: [3, 4], hard: [3, 5], exam_plus: [4, 5] }[difficulty] as [number, number];
    const vals = r.shuffle(Array.from({ length: 40 }, (_, i) => i + 1)).slice(0, R * C);
    const m = Array.from({ length: R }, (_, i) => vals.slice(i * C, i * C + C));
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, m, null);
      lineTags[l] = tagLines(code[l]!, [["top <= bottom", "spiral-traversal"], ["left <= right", "boundary-traversal"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, m, mm)]));
    return {
      params: { m },
      stem: `Spiral traversal (clockwise from the top-left) of the ${R}×${C} matrix with rows ${m.map((row) => row.join(" ")).join(" / ")}. What is printed?`,
      difficulty,
      watchedVars: ["top", "bottom", "left", "right"],
      code,
      lineTags,
      mutations: [
        { tag: "spiral-repeat", whyWrong: "This output walks the bottom row and left column even after the bounds have crossed, so part of the middle is printed twice. Each of those two legs needs its own top <= bottom / left <= right check.", code: mut("noChecks") },
        { tag: "spiral-is-rowwise", whyWrong: "This is plain row-by-row order. A spiral goes around the outer ring first, then the next ring inward.", code: mut("rowMajor") },
        { tag: "spiral-direction", whyWrong: "This output goes down the first column first (counter-clockwise). The clockwise spiral starts along the top row to the right.", code: mut("ccw") },
        { tag: "spiral-is-rowwise", whyWrong: "This is a zig-zag (snake) order: rows left-to-right and right-to-left alternately. A spiral circles inward ring by ring.", code: mut("snake") },
      ],
      explain: (answer) => "Go right along the top row, down the right column, then — only while rows and columns remain — left along the bottom row and up the left column; shrink the bounds after each leg. Output: " + answer,
    };
  },
};
