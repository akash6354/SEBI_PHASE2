/**
 * Output questions on square matrix multiplication with the triple loop C[i][j] += A[i][k] · B[k][j], counting
 * the scalar multiplications (n³). C is printed row by row (rows separated by " / "), then the count. Wrong
 * options are executed mutations: element-wise product (n² multiplications), B's indices swapped (B[j][k]), the
 * sum overwritten instead of accumulated.
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "elementwise" | "swapB" | "overwrite";

function cLike(lang: Lang, A: number[][], B: number[][], mut: Mut): string {
  const n = A.length;
  const ind = lang === "java" ? "        " : "    ";
  const lit = (M: number[][]) => M.map((r) => `{${r.join(", ")}}`).join(", ");
  const decl = (name: string, M: number[][]) => (lang === "java" ? `int[][] ${name} = {${lit(M)}};` : `int ${name}[${n}][${n}] = {${lit(M)}};`);
  const inner = mut === "elementwise"
    ? [`for (int i = 0; i < ${n}; i++) for (int j = 0; j < ${n}; j++) { C[i][j] = A[i][j] * B[i][j]; mults++; }`]
    : [`for (int i = 0; i < ${n}; i++) for (int j = 0; j < ${n}; j++) for (int k = 0; k < ${n}; k++) { C[i][j] ${mut === "overwrite" ? "=" : "+="} A[i][k] * ${mut === "swapB" ? "B[j][k]" : "B[k][j]"}; mults++; }`];
  const pr = lang === "c"
    ? `for (int i = 0; i < ${n}; i++) for (int j = 0; j < ${n}; j++) printf("%s%d", j ? " " : (i ? " / " : ""), C[i][j]);\n${ind}printf("\\nmults=%d\\n", mults);`
    : lang === "cpp"
      ? `for (int i = 0; i < ${n}; i++) for (int j = 0; j < ${n}; j++) std::cout << (j ? " " : (i ? " / " : "")) << C[i][j];\n${ind}std::cout << "\\nmults=" << mults << std::endl;`
      : `StringBuilder s = new StringBuilder();\n${ind}for (int i = 0; i < ${n}; i++) for (int j = 0; j < ${n}; j++) s.append(j > 0 ? " " : (i > 0 ? " / " : "")).append(C[i][j]);\n${ind}System.out.println(s + "\\nmults=" + mults);`;
  const body = [decl("A", A), decl("B", B), lang === "java" ? `int[][] C = new int[${n}][${n}];` : `int C[${n}][${n}] = {{0}};`, "int mults = 0;", ...inner, pr].map((l) => ind + l).join("\n");
  return lang === "c" ? C_MAIN(body) : lang === "cpp" ? CPP_MAIN(body) : JAVA_MAIN(body);
}

function python(A: number[][], B: number[][], mut: Mut): string {
  const n = A.length;
  const lit = (M: number[][]) => `[${M.map((r) => `[${r.join(", ")}]`).join(", ")}]`;
  const loop = mut === "elementwise"
    ? [`for i in range(${n}):`, `    for j in range(${n}):`, "        C[i][j] = A[i][j] * B[i][j]", "        mults += 1"]
    : [`for i in range(${n}):`, `    for j in range(${n}):`, `        for k in range(${n}):`, `            C[i][j] ${mut === "overwrite" ? "=" : "+="} A[i][k] * ${mut === "swapB" ? "B[j][k]" : "B[k][j]"}`, "            mults += 1"];
  return [`A = ${lit(A)}`, `B = ${lit(B)}`, `C = [[0] * ${n} for _ in range(${n})]`, "mults = 0", ...loop, 'print(" / ".join(" ".join(map(str, row)) for row in C))', 'print(f"mults={mults}")'].join("\n");
}

function program(lang: Lang, A: number[][], B: number[][], mut: Mut): string {
  return lang === "python" ? python(A, B, mut) : cLike(lang, A, B, mut);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-matmul",
  version: "1",
  nodeIds: ["ds.matrix.multiplication"],
  type: "output",
  subconcepts: ["matmul-triple-loop", "matmul-cost"],
  languages: LANGS,
  seeds: 80,
  generate(seed) {
    const r = prng(seed + 5050);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const n = difficulty === "easy" || difficulty === "medium" ? 2 : 3;
    const mk = () => Array.from({ length: n }, () => Array.from({ length: n }, () => r.int(-2, 5)));
    const A = mk(), B = mk();
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, A, B, null);
      lineTags[l] = tagLines(code[l]!, [["A[i][k] * B[k][j]", "matmul-triple-loop"], ["mults", "matmul-cost"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, A, B, mm)]));
    const show = (M: number[][]) => M.map((row) => row.join(" ")).join(" / ");
    return {
      params: { A, B },
      stem: `A = ${show(A)} and B = ${show(B)} (rows separated by /). C = A × B is computed with the triple loop, counting scalar multiplications. What is printed?`,
      difficulty,
      watchedVars: ["i", "j", "k"],
      code,
      lineTags,
      mutations: [
        { tag: "matmul-elementwise", whyWrong: `This output multiplies matching entries (A[i][j]·B[i][j]). The matrix product's C[i][j] is the dot product of row i of A with column j of B — ${n}³ = ${n ** 3} multiplications, not ${n * n}.`, code: mut("elementwise") },
        { tag: "matmul-index-swap", whyWrong: "This output uses B[j][k] — row j of B instead of column j. C[i][j] = Σk A[i][k]·B[k][j].", code: mut("swapB") },
        { tag: "matmul-no-accumulate", whyWrong: "This output overwrites C[i][j] on every k, keeping only the last product. The products must be added up (+=).", code: mut("overwrite") },
      ],
      explain: (answer) => `C[i][j] = Σk A[i][k]·B[k][j]: row i of A against column j of B, ${n} multiplications per entry, ${n ** 3} in total. Output:\n${answer}`,
    };
  },
};
