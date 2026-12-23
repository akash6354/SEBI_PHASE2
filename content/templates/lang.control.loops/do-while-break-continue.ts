/**
 * Output questions on loop control: a do-while whose condition is false at the start still runs once (Python
 * emulates it with while True + break); a while with the same false condition runs zero times; a for loop that
 * `continue`s on multiples of c and `break`s at the first value >= b. The program prints the do-while count,
 * the while count, and the values the for loop kept. Wrong options are executed mutations: the do-while run zero
 * times, break and continue swapped, and the break test moved after the value is kept.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "doZero" | "swapBC" | "keepThenBreak";
type P = { start: number; c: number; b: number; n: number };

function program(lang: Lang, p: P, m: Mut): string {
  const brk = m === "swapBC" ? "continue" : "break";
  const cnt = m === "swapBC" ? "break" : "continue";
  if (lang === "python") {
    const body = m === "keepThenBreak"
      ? [`    if i % ${p.c} == 0:`, `        ${cnt}`, "    kept.append(i)", `    if i >= ${p.b}:`, `        ${brk}`]
      : [`    if i >= ${p.b}:`, `        ${brk}`, `    if i % ${p.c} == 0:`, `        ${cnt}`, "    kept.append(i)"];
    return [
      `x, d, w = ${p.start}, 0, 0`,
      ...(m === "doZero" ? ["while x < 0:", "    d += 1", "    x += 1"] : ["while True:", "    d += 1", "    x += 1", "    if not x < 0:", "        break"]),
      `y = ${p.start}`,
      "while y < 0:",
      "    w += 1",
      "    y += 1",
      "kept = []",
      `for i in range(1, ${p.n}):`,
      ...body,
      'print(d, w, ",".join(map(str, kept)))',
    ].join("\n");
  }
  const java = lang === "java";
  const body = m === "keepThenBreak"
    ? `if (i % ${p.c} == 0) ${cnt}; ${java ? 'kept.append(i).append(",");' : 'kept += std::to_string(i) + ",";'} if (i >= ${p.b}) ${brk};`
    : `if (i >= ${p.b}) ${brk}; if (i % ${p.c} == 0) ${cnt}; ${java ? 'kept.append(i).append(",");' : 'kept += std::to_string(i) + ",";'}`;
  const lines = [
    `int x = ${p.start}, d = 0, w = 0;`,
    m === "doZero" ? "while (x < 0) { d++; x++; }" : "do { d++; x++; } while (x < 0);",
    `int y = ${p.start};`,
    "while (y < 0) { w++; y++; }",
    java ? "StringBuilder kept = new StringBuilder();" : "std::string kept;",
    `for (int i = 1; i < ${p.n}; i++) { ${body} }`,
    java ? 'String k = kept.length() > 0 ? kept.substring(0, kept.length() - 1) : "";' : 'std::string k = kept.empty() ? "" : kept.substr(0, kept.size() - 1);',
    java ? 'System.out.println(d + " " + w + " " + k);' : 'std::cout << d << " " << w << " " << k << std::endl;',
  ];
  return java ? javaProg(lines) : cppProg(lines, "", "#include <iostream>\n#include <string>");
}

export const template: Template = {
  id: "tpl-do-while-break-continue",
  version: "1",
  nodeIds: ["lang.control.loops"],
  type: "output",
  subconcepts: ["while-vs-do-while", "for-loop-count", "loop-variable-after-loop"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 6451);
    const difficulty = difficultyOf(seed);
    const p: P = { start: r.int(0, 9), c: r.int(2, 4), b: r.int(5, 9), n: r.int(10, 14) };
    if (p.b % p.c === 0 && difficulty === "easy") return null;
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["do {", "while-vs-do-while"], ["while True", "while-vs-do-while"], ["break", "for-loop-count"], ["continue", "loop-variable-after-loop"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `x = y = ${p.start}. A do-while (Python: while True with a final break test) and a while loop both run "count += 1; value += 1" while value < 0. Then for i = 1..${p.n - 1}: break if i >= ${p.b}; skip (continue) if i is a multiple of ${p.c}; otherwise keep i. What does the program print?`,
      difficulty,
      watchedVars: ["d", "w", "i"],
      code,
      lineTags,
      mutations: [
        { tag: "do-while-zero", whyWrong: "This output lets the do-while run zero times. A do-while tests its condition AFTER the body, so the body always runs at least once.", code: mut("doZero") },
        { tag: "break-continue-confused", whyWrong: "This output swaps break and continue. break leaves the loop; continue skips only the rest of the current iteration.", code: mut("swapBC") },
        { tag: "break-after-keep", whyWrong: `This output keeps the value that triggers the break. The test i >= ${p.b} comes first, so that value is never kept.`, code: mut("keepThenBreak") },
      ],
      explain: (answer) => `The do-while body runs once even though ${p.start} < 0 is false; the while loop runs zero times. The for loop stops at ${p.b} and skips multiples of ${p.c}. Output: ${answer}`,
    };
  },
};
