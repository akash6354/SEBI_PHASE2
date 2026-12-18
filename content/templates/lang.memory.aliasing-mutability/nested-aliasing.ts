/**
 * Output questions on aliasing with nested structures (Java, Python — same semantics in both):
 *   g is an m×n grid of separate rows; s is a SHALLOW copy (g.clone() / list(g)), so s and g share row objects:
 *   s[0][c0] = v1 shows in g, but s[1] = a new row replaces s's slot only.
 *   rows holds the SAME row object m times (Java {r, r, r}; Python [[0] * n] * m), so rows[0][c1] = v2 shows in
 *   every row.
 * Wrong options are executed mutations: s made a deep copy, the row replacement done in place (visible in g),
 * rows built from separate row objects, s made a plain alias of g.
 */
import { prng, tagLines, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type P = { m: number; n: number; c0: number; v1: number; c1: number; v2: number; v3: number };
type Mut = null | "deep" | "rowInPlace" | "freshRows" | "alias";

function java(p: P, mut: Mut): string {
  const sLine = mut === "deep"
    ? `int[][] s = new int[${p.m}][]; for (int i = 0; i < ${p.m}; i++) s[i] = g[i].clone();`
    : mut === "alias" ? "int[][] s = g;" : "int[][] s = g.clone();";
  const rowsLine = mut === "freshRows"
    ? `int[][] rows = new int[${p.m}][${p.n}];`
    : `int[] r = new int[${p.n}];\n        int[][] rows = {${Array(p.m).fill("r").join(", ")}};`;
  return JAVA_MAIN([
    `        int[][] g = new int[${p.m}][${p.n}];`,
    `        ${sLine}`,
    `        s[0][${p.c0}] = ${p.v1};`,
    mut === "rowInPlace" ? `        java.util.Arrays.fill(s[1], ${p.v3});` : `        s[1] = new int[${p.n}]; java.util.Arrays.fill(s[1], ${p.v3});`,
    `        ${rowsLine}`,
    `        rows[0][${p.c1}] = ${p.v2};`,
    '        System.out.println("g=" + java.util.Arrays.deepToString(g));',
    '        System.out.println("s=" + java.util.Arrays.deepToString(s));',
    '        System.out.println("rows=" + java.util.Arrays.deepToString(rows));',
  ].join("\n"));
}

function python(p: P, mut: Mut): string {
  return [
    `g = [[0] * ${p.n} for _ in range(${p.m})]`,
    mut === "deep" ? "s = [row[:] for row in g]" : mut === "alias" ? "s = g" : "s = list(g)",
    `s[0][${p.c0}] = ${p.v1}`,
    mut === "rowInPlace" ? `s[1][:] = [${p.v3}] * ${p.n}` : `s[1] = [${p.v3}] * ${p.n}`,
    mut === "freshRows" ? `rows = [[0] * ${p.n} for _ in range(${p.m})]` : `rows = [[0] * ${p.n}] * ${p.m}`,
    `rows[0][${p.c1}] = ${p.v2}`,
    'print(f"g={g}")',
    'print(f"s={s}")',
    'print(f"rows={rows}")',
  ].join("\n");
}

const LANGS: Lang[] = ["java", "python"];

export const template: Template = {
  id: "tpl-nested-aliasing",
  version: "1",
  nodeIds: ["lang.memory.aliasing-mutability"],
  type: "output",
  subconcepts: ["alias-same-object", "shallow-vs-deep-copy", "list-multiplication-trap", "list-copy-vs-alias"],
  languages: LANGS,
  seeds: 60,
  generate(seed) {
    const r = prng(seed + 8080);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const m = difficulty === "easy" ? 2 : 3, n = difficulty === "exam_plus" ? 3 : 2;
    const p: P = { m, n, c0: r.int(0, n - 1), v1: r.int(1, 9), c1: r.int(0, n - 1), v2: r.int(1, 9), v3: r.int(1, 9) };
    const code: Partial<Record<Lang, string>> = { java: java(p, null), python: python(p, null) };
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) lineTags[l] = tagLines(code[l]!, [["clone()", "shallow-vs-deep-copy"], ["list(g)", "shallow-vs-deep-copy"], ["{r, r", "list-multiplication-trap"], [`[[0] * ${n}] * ${m}`, "list-multiplication-trap"], ["s[1] = ", "list-copy-vs-alias"]]);
    const mut = (mm: Mut) => ({ java: java(p, mm), python: python(p, mm) });
    return {
      params: p,
      stem: `g is a ${m}×${n} grid of zeros with separate rows; s is a shallow copy of g. s[0][${p.c0}] = ${p.v1}, then s[1] is replaced by a NEW row of ${p.v3}s. rows holds the same zero row ${m} times, and rows[0][${p.c1}] = ${p.v2}. What is printed?`,
      difficulty,
      watchedVars: ["g", "s", "rows"],
      code,
      lineTags,
      mutations: [
        { tag: "shallow-vs-deep-copy", whyWrong: "This output treats the copy as deep. A shallow copy has its own outer array/list but shares the row objects, so s[0][…] = … changes g's row too.", code: mut("deep") },
        { tag: "aliasing-vs-copy", whyWrong: "This output makes the row replacement show in g. s[1] = a new row only changes which row s's slot 1 refers to; g still has its old row.", code: mut("rowInPlace") },
        { tag: "list-mult-trap", whyWrong: "This output gives rows separate inner rows. rows contains the same row object several times, so changing rows[0] changes every row.", code: mut("freshRows") },
        { tag: "aliasing-vs-copy", whyWrong: "This output treats s as another name for g. g.clone() / list(g) does create a new outer array/list, so replacing s[1] leaves g alone.", code: mut("alias") },
      ],
      explain: (answer) => "A shallow copy is a new outer container holding the same inner rows: element writes through it are shared, but replacing one of its slots is not. A list (or array) holding one row object several times shows every write in all of them. Output:\n" + answer,
    };
  },
};
