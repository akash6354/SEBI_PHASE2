/**
 * Output questions on 2-D array address calculation: A[lr..ur][lc..uc] stored from base address B with w bytes
 * per element, in row-major or column-major order.
 *   row-major:    B + ((i − lr) · cols + (j − lc)) · w
 *   column-major: B + ((j − lc) · rows + (i − lr)) · w
 * The program computes the address of A[i][j] (and the rows/cols it used). Wrong options are executed
 * mutations: the other storage order, the lower bounds ignored, the element size ignored, the wrong dimension
 * used as the stride.
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type P = { B: number; w: number; lr: number; ur: number; lc: number; uc: number; i: number; j: number; rowMajor: boolean };
type Mut = null | "otherOrder" | "noLower" | "noSize" | "wrongStride";

function formula(p: P, mut: Mut): string {
  const row = mut === "otherOrder" ? !p.rowMajor : p.rowMajor;
  const di = mut === "noLower" ? "i" : "(i - lr)";
  const dj = mut === "noLower" ? "j" : "(j - lc)";
  const w = mut === "noSize" ? "" : " * w";
  if (row) return `base + (${di} * ${mut === "wrongStride" ? "rows" : "cols"} + ${dj})${w}`;
  return `base + (${dj} * ${mut === "wrongStride" ? "cols" : "rows"} + ${di})${w}`;
}

function program(lang: Lang, p: P, mut: Mut): string {
  const f = formula(p, mut);
  if (lang === "python") {
    return [`base, w = ${p.B}, ${p.w}`, `lr, ur, lc, uc = ${p.lr}, ${p.ur}, ${p.lc}, ${p.uc}`, `i, j = ${p.i}, ${p.j}`, "rows, cols = ur - lr + 1, uc - lc + 1", `addr = ${f}`, 'print(f"rows={rows} cols={cols} addr={addr}")'].join("\n");
  }
  const ind = lang === "java" ? "        " : "    ";
  const lines = [
    `int base = ${p.B}, w = ${p.w};`,
    `int lr = ${p.lr}, ur = ${p.ur}, lc = ${p.lc}, uc = ${p.uc};`,
    `int i = ${p.i}, j = ${p.j};`,
    "int rows = ur - lr + 1, cols = uc - lc + 1;",
    `int addr = ${f};`,
    ...(lang !== "java" && mut === "noSize" ? ["(void)w;"] : []),
    ...(lang !== "java" && mut === "noLower" ? ["(void)lr; (void)lc;"] : []),
    lang === "c" ? 'printf("rows=%d cols=%d addr=%d\\n", rows, cols, addr);' : lang === "cpp" ? 'std::cout << "rows=" << rows << " cols=" << cols << " addr=" << addr << std::endl;' : 'System.out.println("rows=" + rows + " cols=" + cols + " addr=" + addr);',
  ];
  const body = lines.map((l) => ind + l).join("\n");
  return lang === "c" ? C_MAIN(body) : lang === "cpp" ? CPP_MAIN(body) : JAVA_MAIN(body);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-address-calc",
  version: "1",
  nodeIds: ["ds.matrix.address"],
  type: "output",
  subconcepts: ["row-major-address", "column-major-address", "address-nonzero-lower-bound"],
  languages: LANGS,
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 6060);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const lr = difficulty === "easy" ? 0 : r.int(1, 5);
    const lc = difficulty === "easy" ? 0 : difficulty === "medium" ? r.int(1, 3) : r.int(-3, 4);
    const ur = lr + r.int(3, 8), uc = lc + r.int(3, 8);
    if (ur - lr === uc - lc) return null; // rows ≠ cols so the stride matters
    const p: P = { B: r.int(10, 40) * 50, w: [2, 4, 8][r.int(0, 2)], lr, ur, lc, uc, i: r.int(lr + 1, ur), j: r.int(lc + 1, uc), rowMajor: r.chance(0.5) };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["(i - lr) * cols", "row-major-address"], ["(j - lc) * rows", "column-major-address"], ["(i - lr)", "address-nonzero-lower-bound"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, p, mm)]));
    return {
      params: p,
      stem: `A[${lr}..${ur}][${lc}..${uc}] is stored in ${p.rowMajor ? "row" : "column"}-major order from base address ${p.B}, ${p.w} bytes per element. The program computes the address of A[${p.i}][${p.j}]. What is printed?`,
      difficulty,
      watchedVars: ["rows", "cols", "addr"],
      code,
      lineTags,
      mutations: [
        { tag: "row-col-major-swapped", whyWrong: `This output uses the ${p.rowMajor ? "column" : "row"}-major formula. In ${p.rowMajor ? "row" : "column"}-major order the ${p.rowMajor ? "row" : "column"} offset is multiplied by the length of a ${p.rowMajor ? "row (cols)" : "column (rows)"}.`, code: mut("otherOrder") },
        { tag: "address-lower-bound-ignored", whyWrong: `This output uses i and j directly. The offsets are counted from the lower bounds: (i − ${lr}) and (j − ${lc}).`, code: mut("noLower") },
        { tag: "address-size-ignored", whyWrong: `This output counts elements, not bytes. The element offset must be multiplied by the element size (${p.w} bytes).`, code: mut("noSize") },
        { tag: "address-wrong-dimension", whyWrong: `This output strides by the wrong dimension. ${p.rowMajor ? "Each full row before row i holds cols elements" : "Each full column before column j holds rows elements"}.`, code: mut("wrongStride") },
      ],
      explain: (answer) => `rows = ${ur - lr + 1}, cols = ${uc - lc + 1}. ${p.rowMajor ? "Row-major: B + ((i − lr)·cols + (j − lc))·w" : "Column-major: B + ((j − lc)·rows + (i − lr))·w"}. Output: ${answer}`,
    };
  },
};
