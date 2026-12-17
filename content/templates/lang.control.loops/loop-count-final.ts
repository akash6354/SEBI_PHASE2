/**
 * Output questions on counting loop iterations and the loop variable's value after the loop.
 * for (i = s; i < b (or <=); i += k) — Python uses the equivalent while loop so the variable survives.
 * Wrong options are executed mutations: the other comparison, step ignored, start ignored, last-iteration value.
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type P = { s: number; b: number; k: number; le: boolean };
type Mut = null | "flip" | "step1" | "start0" | "lastval";

function program(lang: Lang, p: P, mut: Mut): string {
  const le = mut === "flip" ? !p.le : p.le;
  const op = le ? "<=" : "<";
  const s = mut === "start0" ? 0 : p.s;
  const k = mut === "step1" ? 1 : p.k;
  const inc = k === 1 ? "i++" : `i += ${k}`;
  if (lang === "python") {
    return [
      `count, i, last = 0, ${s}, None`,
      `while i ${op} ${p.b}:`,
      "    count += 1",
      "    last = i",
      `    i += ${k}`,
      mut === "lastval" ? "print(count, last)" : "print(count, i)",
    ].join("\n");
  }
  const ind = lang === "java" ? "        " : "    ";
  const body = [
    `${ind}int count = 0, last = -1, i;`,
    `${ind}for (i = ${s}; i ${op} ${p.b}; ${inc}) {`,
    `${ind}    count++;`,
    `${ind}    last = i;`,
    `${ind}}`,
  ];
  const fin = mut === "lastval" ? "last" : "i";
  if (lang === "c") { body.push(`${ind}printf("%d %d\\n", count, ${fin});`); if (mut !== "lastval") body.push(`${ind}(void)last;`); return C_MAIN(body.join("\n")); }
  if (lang === "cpp") { body.push(`${ind}std::cout << count << " " << ${fin} << std::endl;`); if (mut !== "lastval") body.push(`${ind}(void)last;`); return CPP_MAIN(body.join("\n")); }
  body.push(`${ind}System.out.println(count + " " + ${fin});`);
  return JAVA_MAIN(body.join("\n"));
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-loop-count-final",
  version: "1",
  nodeIds: ["lang.control.loops"],
  type: "output",
  subconcepts: ["for-loop-count", "loop-variable-after-loop"],
  languages: LANGS,
  seeds: 160,
  generate(seed) {
    const r = prng(seed + 77);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const s = { easy: r.int(0, 2), medium: r.int(1, 5), hard: r.int(2, 9), exam_plus: r.int(3, 12) }[difficulty];
    const k = { easy: 1, medium: r.int(2, 3), hard: r.int(2, 4), exam_plus: r.int(3, 5) }[difficulty];
    const b = s + r.int(4, 14);
    const le = r.chance(0.5);
    if (s === 0 && k === 1) return null;
    const p: P = { s, b, k, le };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [[`i ${le ? "<=" : "<"} ${b}`, "for-loop-count"], ["count, i)", "loop-variable-after-loop"], ["count + \" \" + i", "loop-variable-after-loop"], ["count, i);", "loop-variable-after-loop"], ["<< i <<", "loop-variable-after-loop"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, p, mm)]));
    return {
      params: p,
      stem: `The loop starts at i = ${s}, continues while i ${le ? "<=" : "<"} ${b}, and adds ${k} each time. The number of iterations and the value of i AFTER the loop are printed. What is printed?`,
      difficulty,
      watchedVars: ["i", "count"],
      code,
      lineTags,
      mutations: [
        { tag: "loop-bound-off-by-one", whyWrong: `This output uses ${le ? "<" : "<="} instead of ${le ? "<=" : "<"}, which changes whether i = ${b} (if reached) runs.`, code: mut("flip") },
        { tag: "loop-final-value", whyWrong: "This prints the value of i in the LAST iteration. After the loop, i has been incremented once more — to the first value that fails the test.", code: mut("lastval") },
        { tag: "loop-step-ignored", whyWrong: `This output counts in steps of 1; the loop adds ${k} each time.`, code: mut("step1") },
        { tag: "lower-bound-ignored", whyWrong: `This output starts counting at 0; the loop starts at ${s}.`, code: mut("start0") },
      ],
      explain: (answer) => `i takes the values ${s}, ${s + k}, ${s + 2 * k}, … while i ${le ? "<=" : "<"} ${b}; the loop ends at the first value that fails the test, and that value stays in i. Output: ${answer}`,
    };
  },
};
