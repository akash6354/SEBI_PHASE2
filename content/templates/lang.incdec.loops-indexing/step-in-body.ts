/**
 * Output questions (C++, Java) on a loop whose index is ALSO incremented inside the body: for (i = 0; i < n; i += s)
 * sum += a[i++]; reads a[i] then moves i on by 1, after which the update adds s, so each pass advances s + 1.
 * The program prints the elements summed (in order), the sum and the final i. Wrong options are executed
 * mutations: a[++i] (the index moved before reading), the body's i++ dropped (advance only s), and the final i
 * reported without the last update.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "preInc" | "noBodyInc" | "finalNoUpdate";
type P = { a: number[]; s: number };

function program(lang: Lang, p: P, m: Mut): string {
  const n = p.a.length;
  const read = m === "preInc" ? "a[++i]" : m === "noBodyInc" ? "a[i]" : "a[i++]";
  const cond = `i < ${n - 1}`;
  const fin = m === "finalNoUpdate" ? `(i - ${p.s})` : "i";
  const java = lang === "java";
  const lines = [
    java ? `int[] a = {${p.a.join(", ")}};` : `int a[] = {${p.a.join(", ")}};`,
    "int sum = 0, i;",
    java ? "StringBuilder used = new StringBuilder();" : "std::string used;",
    `for (i = 0; ${cond}; i += ${p.s}) { int x = ${read}; sum += x; ${java ? 'used.append(x).append(",");' : 'used += std::to_string(x) + ",";'} }`,
    java ? `System.out.println(used + " sum=" + sum + " i=" + ${fin});` : `std::cout << used << " sum=" << sum << " i=" << ${fin} << std::endl;`,
  ];
  return java ? javaProg(lines) : cppProg(lines, "", "#include <iostream>\n#include <string>");
}

export const template: Template = {
  id: "tpl-step-in-body",
  version: "1",
  nodeIds: ["lang.incdec.loops-indexing"],
  type: "output",
  subconcepts: ["incdec-array-index", "incdec-loop-update", "incdec-off-by-one"],
  languages: ["cpp", "java"],
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 2287);
    const difficulty = difficultyOf(seed);
    const n = { easy: 7, medium: 8, hard: 9, exam_plus: 10 }[difficulty];
    const a = Array.from({ length: n }, () => r.int(1, 9));
    const s = r.int(1, 2);
    // the loop bound i < n - 1 keeps a[++i] (reads up to index n - 1) inside the array in every variant
    const p: P = { a, s };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of ["cpp", "java"] as Lang[]) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["a[i++]", "incdec-array-index"], [`i += ${s}`, "incdec-loop-update"], [`i < ${n - 1}`, "incdec-off-by-one"]]);
    }
    const mut = (m: Mut) => Object.fromEntries((["cpp", "java"] as Lang[]).map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `a = {${a.join(", ")}}. for (i = 0; i < ${n - 1}; i += ${s}) { x = a[i++]; sum += x; } — the body also increments i. The program prints each x (comma-terminated), the sum and the final i. What is printed?`,
      difficulty,
      watchedVars: ["i", "sum", "x"],
      code,
      lineTags,
      mutations: [
        { tag: "incdec-index-timing", whyWrong: "This output reads a[++i], moving the index before reading. a[i++] reads a[i] first and only then adds 1.", code: mut("preInc") },
        { tag: "incdec-body-skip", whyWrong: `This output ignores the i++ in the body, so i advances only by ${s}. Each pass moves i by 1 in the body and ${s} in the update: ${s + 1} in all.`, code: mut("noBodyInc") },
        { tag: "incdec-final-value", whyWrong: `This output reports i before the last update. After the final pass, i += ${s} still runs before the condition fails, and that is the value i keeps.`, code: mut("finalNoUpdate") },
      ],
      explain: (answer) => `i takes the values 0, ${s + 1}, ${2 * (s + 1)}, ...: each pass reads a[i], then i++ and i += ${s}. The loop stops once i reaches ${n - 1} or more. Output: ${answer}`,
    };
  },
};
