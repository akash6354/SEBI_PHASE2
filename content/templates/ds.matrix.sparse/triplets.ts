/**
 * Output questions on the triplet (coordinate) representation of a sparse matrix: a header (rows cols count)
 * followed by (row col value) for each non-zero, in row-major order; then the transpose in the same form
 * (rows and cols swapped, each (r, c, v) becomes (c, r, v), re-sorted by the new row). Wrong options are executed
 * mutations: the header count as rows·cols, the transpose without swapping row and column, the transpose swapped
 * but left in the original order.
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "countAll" | "noSwap" | "unsorted";

function cLike(lang: Lang, M: number[][], mut: Mut): string {
  const R = M.length, C = M[0].length;
  const ind = lang === "java" ? "        " : "    ";
  const java = lang === "java";
  const lit = M.map((r) => `{${r.join(", ")}}`).join(", ");
  const say = (fmt: string, args: string) => (lang === "c" ? `printf("${fmt.replace(/\{\}/g, "%d")}", ${args});` : lang === "cpp" ? `std::cout << ${args.split(", ").map((a, i) => (i ? `" " << ${a}` : a)).join(" << ")} << "${fmt.endsWith("; ") ? "; " : ""}";` : `System.out.print(${args.split(", ").join(' + " " + ')} + "${fmt.endsWith("; ") ? "; " : ""}");`);
  const head = (r: string, c: string, n: string) => say("{} {} {}; ", `${r}, ${c}, ${n}`);
  const trip = (a: string, b: string, v: string) => say("{} {} {}; ", `${a}, ${b}, ${v}`);
  const lines = [
    java ? `int[][] m = {${lit}};` : `int m[${R}][${C}] = {${lit}};`,
    `int n = 0;`,
    `for (int i = 0; i < ${R}; i++) for (int j = 0; j < ${C}; j++) if (m[i][j] != 0) n++;`,
    head(`${R}`, `${C}`, mut === "countAll" ? `${R * C}` : "n"),
    `for (int i = 0; i < ${R}; i++) for (int j = 0; j < ${C}; j++) if (m[i][j] != 0) { ${trip("i", "j", "m[i][j]")} }`,
    lang === "c" ? 'printf("| ");' : lang === "cpp" ? 'std::cout << "| ";' : 'System.out.print("| ");',
    head(mut === "noSwap" ? `${R}` : `${C}`, mut === "noSwap" ? `${C}` : `${R}`, "n"),
    mut === "noSwap"
      ? `for (int i = 0; i < ${R}; i++) for (int j = 0; j < ${C}; j++) if (m[i][j] != 0) { ${trip("i", "j", "m[i][j]")} }`
      : mut === "unsorted"
        ? `for (int i = 0; i < ${R}; i++) for (int j = 0; j < ${C}; j++) if (m[i][j] != 0) { ${trip("j", "i", "m[i][j]")} }`
        : `for (int j = 0; j < ${C}; j++) for (int i = 0; i < ${R}; i++) if (m[i][j] != 0) { ${trip("j", "i", "m[i][j]")} }`,
    lang === "c" ? 'printf("\\n");' : lang === "cpp" ? "std::cout << std::endl;" : "System.out.println();",
  ];
  const body = lines.map((l) => ind + l).join("\n");
  return lang === "c" ? C_MAIN(body) : lang === "cpp" ? CPP_MAIN(body) : JAVA_MAIN(body);
}

function python(M: number[][], mut: Mut): string {
  const R = M.length, C = M[0].length;
  const t2 = mut === "noSwap"
    ? "tr = [(i, j, m[i][j]) for i in range(R) for j in range(C) if m[i][j]]"
    : mut === "unsorted"
      ? "tr = [(j, i, m[i][j]) for i in range(R) for j in range(C) if m[i][j]]"
      : "tr = [(j, i, m[i][j]) for j in range(C) for i in range(R) if m[i][j]]";
  return [
    `m = [${M.map((r) => `[${r.join(", ")}]`).join(", ")}]`,
    `R, C = ${R}, ${C}`,
    "t1 = [(i, j, m[i][j]) for i in range(R) for j in range(C) if m[i][j]]",
    t2,
    "fmt = lambda t: \"\".join(f\"{a} {b} {c}; \" for a, b, c in t)",
    `print(f"${mut === "countAll" ? `{R} {C} {R * C}` : "{R} {C} {len(t1)}"}; " + fmt(t1) + "| " + ${mut === "noSwap" ? 'f"{R} {C} {len(tr)}; "' : 'f"{C} {R} {len(tr)}; "'} + fmt(tr))`,
  ].join("\n");
}

function program(lang: Lang, M: number[][], mut: Mut): string {
  return lang === "python" ? python(M, mut) : cLike(lang, M, mut);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-sparse-triplets",
  version: "1",
  nodeIds: ["ds.matrix.sparse"],
  type: "output",
  subconcepts: ["triplet-representation", "sparse-transpose", "sparse-space-saving"],
  languages: LANGS,
  seeds: 80,
  generate(seed) {
    const r = prng(seed + 2626);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const [R, C] = { easy: [3, 3], medium: [3, 4], hard: [4, 4], exam_plus: [4, 5] }[difficulty] as [number, number];
    const nz = { easy: 3, medium: 4, hard: 4, exam_plus: 5 }[difficulty];
    const M = Array.from({ length: R }, () => Array(C).fill(0));
    const cells = r.shuffle(Array.from({ length: R * C }, (_, k) => k)).slice(0, nz);
    for (const k of cells) M[Math.floor(k / C)][k % C] = r.int(1, 9);
    // the transpose must actually change the order, or the "unsorted" misreading looks right
    const rowMajor = cells.slice().sort((x, y) => x - y);
    const colMajor = cells.slice().sort((x, y) => (x % C) - (y % C) || x - y);
    if (rowMajor.join() === colMajor.join()) return null;
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, M, null);
      lineTags[l] = tagLines(code[l]!, [["!= 0", "triplet-representation"], ["for (int j = 0", "sparse-transpose"], ["tr = ", "sparse-transpose"], ["n++", "sparse-space-saving"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, M, mm)]));
    return {
      params: { M },
      stem: `The ${R}×${C} matrix with rows ${M.map((row) => row.join(" ")).join(" / ")} is written in triplet form (header "rows cols count", then "row col value" per non-zero, row-major), then its transpose in the same form. What is printed?`,
      difficulty,
      watchedVars: [],
      code,
      lineTags,
      mutations: [
        { tag: "sparse-count-all", whyWrong: `This header counts every cell (${R}·${C}). The triplet header stores the number of NON-ZERO entries — the whole point of the representation.`, code: mut("countAll") },
        { tag: "sparse-transpose-confused", whyWrong: "This output copies the triplets unchanged. Transposing swaps the dimensions in the header and the row and column of every triplet.", code: mut("noSwap") },
        { tag: "sparse-transpose-confused", whyWrong: "This output swaps row and column but keeps the old order. The transposed triplets must be re-sorted by their new row (the old column) to stay in row-major order.", code: mut("unsorted") },
      ],
      explain: (answer) => "Store only non-zeros as (row, col, value) in row-major order, with a header giving the dimensions and the count. The transpose swaps the dimensions and each pair (r, c) → (c, r), then orders the triplets by the new row. Output: " + answer,
    };
  },
};
