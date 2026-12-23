/**
 * Output questions on counting how often a loop body runs. Each program runs two loop shapes chosen from:
 *   A dependent inner loop (j from i), B doubling outer with inner up to i, C halving, D harmonic (j += i),
 *   E square-root bound (i * i <= n), and prints both counts.
 * Wrong options are executed mutations applied to every shape they fit: dependent loop treated as a full
 * product, an off-by-one bound, logarithmic stepping treated as linear.
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Shape = "A" | "B" | "C" | "D" | "E";
type Mut = null | "product" | "off" | "linear";

function cShape(s: Shape, v: string, mut: Mut): string {
  switch (s) {
    case "A": return `for (int i = 0; i < n; i++) for (int j = ${mut === "product" ? "0" : "i"}; j ${mut === "off" ? "<=" : "<"} n; j++) ${v}++;`;
    case "B": return `for (int i = 1; i ${mut === "off" ? "<=" : "<"} n; ${mut === "linear" ? "i++" : "i *= 2"}) for (int j = 0; j < ${mut === "product" ? "n" : "i"}; j++) ${v}++;`;
    case "C": return `for (int i = n; i > ${mut === "off" ? "1" : "0"}; ${mut === "linear" ? "i--" : "i /= 2"}) ${v}++;`;
    case "D": return `for (int i = 1; i ${mut === "off" ? "<" : "<="} n; i++) for (int j = ${mut === "product" ? "1" : "i"}; j <= n; j += ${mut === "product" ? "1" : "i"}) ${v}++;`;
    case "E": return `for (int i = 1; ${mut === "linear" ? "i" : "i * i"} ${mut === "off" ? "<" : "<="} n; i++) ${v}++;`;
  }
}

function pyShape(s: Shape, v: string, mut: Mut): string[] {
  switch (s) {
    case "A": return ["for i in range(n):", `    for j in range(${mut === "product" ? "0" : "i"}, n${mut === "off" ? " + 1" : ""}):`, `        ${v} += 1`];
    case "B": return ["i = 1", `while i ${mut === "off" ? "<=" : "<"} n:`, `    for j in range(${mut === "product" ? "n" : "i"}):`, `        ${v} += 1`, `    i ${mut === "linear" ? "+= 1" : "*= 2"}`];
    case "C": return ["i = n", `while i > ${mut === "off" ? "1" : "0"}:`, `    ${v} += 1`, `    i ${mut === "linear" ? "-= 1" : "//= 2"}`];
    case "D": return [`for i in range(1, n${mut === "off" ? "" : " + 1"}):`, `    for j in range(${mut === "product" ? "1" : "i"}, n + 1${mut === "product" ? "" : ", i"}):`, `        ${v} += 1`];
    case "E": return ["i = 1", `while ${mut === "linear" ? "i" : "i * i"} ${mut === "off" ? "<" : "<="} n:`, `    ${v} += 1`, "    i += 1"];
  }
}

function program(lang: Lang, shapes: [Shape, Shape], n: number, mut: Mut): string {
  if (lang === "python") return [`n = ${n}`, "c1 = c2 = 0", ...pyShape(shapes[0], "c1", mut), ...pyShape(shapes[1], "c2", mut), 'print(f"c1={c1} c2={c2}")'].join("\n");
  const ind = lang === "java" ? "        " : "    ";
  const lines = [`int n = ${n}, c1 = 0, c2 = 0;`, cShape(shapes[0], "c1", mut), cShape(shapes[1], "c2", mut),
    lang === "c" ? 'printf("c1=%d c2=%d\\n", c1, c2);' : lang === "cpp" ? 'std::cout << "c1=" << c1 << " c2=" << c2 << std::endl;' : 'System.out.println("c1=" + c1 + " c2=" + c2);'];
  const body = lines.map((l) => ind + l).join("\n");
  return lang === "c" ? C_MAIN(body) : lang === "cpp" ? CPP_MAIN(body) : JAVA_MAIN(body);
}

const DESC: Record<Shape, string> = {
  A: "for i in 0..n−1, j from i to n−1",
  B: "i = 1, 2, 4, … while i < n, inner j from 0 to i−1",
  C: "i = n, then halved while i > 0",
  D: "for i in 1..n, j = i, 2i, 3i, … ≤ n",
  E: "i = 1, 2, 3, … while i·i ≤ n",
};

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-loop-counts",
  version: "1",
  nodeIds: ["lang.complexity.loop-analysis"],
  type: "compute",
  subconcepts: ["nested-loop-product", "log-loop-halving", "dependent-inner-loop", "harmonic-loop", "sqrt-loop"],
  languages: LANGS,
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 3141);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const pool: Shape[] = difficulty === "easy" ? ["A", "C", "E"] : ["A", "B", "C", "D", "E"];
    const [s1, s2] = r.shuffle([...pool]).slice(0, 2) as [Shape, Shape];
    const n = r.chance(0.3) ? [8, 16, 32][r.int(0, 2)] : r.int(9, 40);
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, [s1, s2], n, null);
      lineTags[l] = tagLines(code[l]!, [["j = i;", "dependent-inner-loop"], ["range(i, n)", "dependent-inner-loop"], ["i *= 2", "log-loop-halving"], ["i /= 2", "log-loop-halving"], ["i //= 2", "log-loop-halving"], ["j += i", "harmonic-loop"], ["i * i", "sqrt-loop"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, [s1, s2], n, mm)]));
    return {
      params: { shapes: [s1, s2], n },
      stem: `n = ${n}. c1 counts the inner statement of (${DESC[s1]}); c2 counts the inner statement of (${DESC[s2]}). What is printed?`,
      difficulty,
      watchedVars: ["i", "j"],
      code,
      lineTags,
      mutations: [
        { tag: "dependent-loop-as-product", whyWrong: "This output treats a dependent inner loop as running the full range every time (a plain product). When the inner bound depends on i, add up the inner counts for each i instead.", code: mut("product") },
        { tag: "loop-bound-off-by-one", whyWrong: "This output shifts a loop bound by one (< vs <=, or stopping one step early). Check the first and last values the loop variable actually takes.", code: mut("off") },
        { tag: "log-loop-as-linear", whyWrong: "This output steps the doubling/halving loop by 1. Multiplying or dividing by 2 each time gives about log₂ n steps, not n.", code: mut("linear") },
      ],
      explain: (answer) => `Count exactly: a dependent inner loop sums its lengths, doubling/halving loops take about log₂ n steps, the harmonic loop sums ⌊n/i⌋, and i·i ≤ n runs ⌊√n⌋ times. Output: ${answer}`,
    };
  },
};
