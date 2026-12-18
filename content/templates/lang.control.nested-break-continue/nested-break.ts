/**
 * Output questions on break and continue in nested loops: for i in 0..A−1, for j in 0..B−1, the inner loop
 * skips j == c (continue) and stops when i + j > lim (break, inner loop only). The program prints how many
 * (i, j) pairs were counted and the sum of 10·i + j over them. Wrong options are executed mutations: break
 * leaving both loops, continue acting as break, break acting as continue.
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type P = { A: number; B: number; c: number; lim: number };
type Mut = null | "breakAll" | "contAsBreak" | "breakAsCont" | "countFirst";

function cLike(lang: Lang, p: P, mut: Mut): string {
  const ind = lang === "java" ? "        " : "    ";
  const cont = mut === "contAsBreak" ? "break;" : "continue;";
  const brk = mut === "breakAsCont" ? "continue;" : mut === "breakAll" ? "{ done = 1; break; }" : "break;";
  const T = lang === "java" ? "true" : "1";
  const lines = [
    `int count = 0, sum = 0${mut === "breakAll" && lang !== "java" ? ", done = 0" : ""};`,
    ...(mut === "breakAll" && lang === "java" ? ["boolean done = false;"] : []),
    `for (int i = 0; i < ${p.A}; i++) {`,
    `    for (int j = 0; j < ${p.B}; j++) {`,
    ...(mut === "countFirst" ? ["        count++;", "        sum += 10 * i + j;"] : []),
    `        if (j == ${p.c}) ${cont}`,
    `        if (i + j > ${p.lim}) ${brk.replace("done = 1", `done = ${T}`)}`,
    ...(mut === "countFirst" ? [] : ["        count++;", "        sum += 10 * i + j;"]),
    "    }",
    ...(mut === "breakAll" ? ["    if (done) break;"] : []),
    "}",
    lang === "c" ? 'printf("count=%d sum=%d\\n", count, sum);' : lang === "cpp" ? 'std::cout << "count=" << count << " sum=" << sum << std::endl;' : 'System.out.println("count=" + count + " sum=" + sum);',
  ];
  const body = lines.map((l) => ind + l).join("\n");
  return lang === "c" ? C_MAIN(body) : lang === "cpp" ? CPP_MAIN(body) : JAVA_MAIN(body);
}

function python(p: P, mut: Mut): string {
  const cont = mut === "contAsBreak" ? "break" : "continue";
  const brk = mut === "breakAsCont" ? ["            continue"] : mut === "breakAll" ? ["            done = True", "            break"] : ["            break"];
  return [
    "count = total = 0",
    ...(mut === "breakAll" ? ["done = False"] : []),
    `for i in range(${p.A}):`,
    `    for j in range(${p.B}):`,
    ...(mut === "countFirst" ? ["        count += 1", "        total += 10 * i + j"] : []),
    `        if j == ${p.c}:`,
    `            ${cont}`,
    `        if i + j > ${p.lim}:`,
    ...brk,
    ...(mut === "countFirst" ? [] : ["        count += 1", "        total += 10 * i + j"]),
    ...(mut === "breakAll" ? ["    if done:", "        break"] : []),
    'print(f"count={count} sum={total}")',
  ].join("\n");
}

function program(lang: Lang, p: P, mut: Mut): string {
  return lang === "python" ? python(p, mut) : cLike(lang, p, mut);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-nested-break",
  version: "1",
  nodeIds: ["lang.control.nested-break-continue"],
  type: "output",
  subconcepts: ["nested-loop-count", "break-inner-only"],
  languages: LANGS,
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 3214);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const A = { easy: 3, medium: 3, hard: 4, exam_plus: 4 }[difficulty];
    const B = { easy: 4, medium: 4, hard: 5, exam_plus: 5 }[difficulty];
    const sim = (c: number, lim: number, m: Mut) => {
      let count = 0, sum = 0;
      outer: for (let i = 0; i < A; i++) {
        for (let j = 0; j < B; j++) {
          if (m === "countFirst") { count++; sum += 10 * i + j; }
          if (j === c) { if (m === "contAsBreak") break; continue; }
          if (i + j > lim) { if (m === "breakAsCont") continue; if (m === "breakAll") break outer; break; }
          if (m !== "countFirst") { count++; sum += 10 * i + j; }
        }
      }
      return `${count} ${sum}`;
    };
    let c = 0, lim = 0;
    for (let tries = 0; ; tries++) {
      if (tries > 40) return null;
      c = r.int(0, B - 2);
      lim = r.int(1, A + B - 3);
      const truth = sim(c, lim, null);
      const wrong = new Set((["breakAll", "contAsBreak", "breakAsCont", "countFirst"] as Mut[]).map((m) => sim(c, lim, m)));
      wrong.delete(truth);
      if (wrong.size >= 3) break;
    }
    const p: P = { A, B, c, lim };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["continue", "nested-loop-count"], ["break", "break-inner-only"], ["count++", "nested-loop-count"], ["count += 1", "nested-loop-count"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, p, mm)]));
    return {
      params: p,
      stem: `i runs 0…${A - 1}; for each i, j runs 0…${B - 1}. The inner loop skips j == ${c} (continue) and stops when i + j > ${lim} (break). Each remaining (i, j) is counted and 10·i + j is added to sum. What is printed?`,
      difficulty,
      watchedVars: ["i", "j", "count"],
      code,
      lineTags,
      mutations: [
        { tag: "break-exits-all", whyWrong: "This output stops both loops at the first break. break leaves only the innermost loop; the outer loop continues with the next i.", code: mut("breakAll") },
        { tag: "break-continue-swapped", whyWrong: `This output treats continue as break, abandoning the rest of the inner loop at j == ${c}. continue skips only that one j.`, code: mut("contAsBreak") },
        { tag: "break-continue-swapped", whyWrong: "This output treats break as continue, so the inner loop keeps going after i + j exceeds the limit. break ends the inner loop for this i.", code: mut("breakAsCont") },
        { tag: "continue-rest-runs", whyWrong: `This output counts j == ${c} as well, as if the lines after continue still ran. continue jumps straight to the next j, skipping the rest of the body.`, code: mut("countFirst") },
      ],
      explain: (answer) => `For each i, j goes up from 0; j == ${c} is skipped, and the inner loop ends as soon as i + j > ${lim} — then the outer loop moves to the next i. Output: ${answer}`,
    };
  },
};
