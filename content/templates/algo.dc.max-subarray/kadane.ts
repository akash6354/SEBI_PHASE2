/**
 * Output questions on the maximum subarray sum with Kadane's algorithm (cur = max(a[i], cur + a[i]),
 * best = max(best, cur), both starting at a[0]). Some instances are all-negative. Wrong options are executed
 * mutations: running sum reset to 0 with best starting at 0, max element only, sum of positives, no restart.
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "resetZero" | "maxElem" | "posSum" | "noRestart" | "wholeSum";

function cLike(lang: Lang, a: number[], mut: Mut): string {
  const ind = lang === "java" ? "        " : "    ";
  let loop: string[];
  if (mut === "resetZero") loop = ["int best = 0, cur = 0;", `for (int i = 0; i < ${a.length}; i++) {`, "    cur = cur + a[i];", "    if (cur < 0) cur = 0;", "    if (cur > best) best = cur;", "}"];
  else if (mut === "maxElem") loop = ["int best = a[0];", `for (int i = 1; i < ${a.length}; i++) if (a[i] > best) best = a[i];`];
  else if (mut === "wholeSum") loop = ["int best = 0;", `for (int i = 0; i < ${a.length}; i++) best += a[i];`];
  else if (mut === "posSum") loop = ["int best = 0;", `for (int i = 0; i < ${a.length}; i++) if (a[i] > 0) best += a[i];`];
  else loop = [
    "int best = a[0], cur = a[0];",
    `for (int i = 1; i < ${a.length}; i++) {`,
    mut === "noRestart" ? "    cur = cur + a[i];" : "    cur = (cur + a[i] > a[i]) ? cur + a[i] : a[i];",
    "    if (cur > best) best = cur;",
    "}",
  ];
  const pr = lang === "c" ? 'printf("best = %d\\n", best);' : lang === "cpp" ? 'std::cout << "best = " << best << std::endl;' : 'System.out.println("best = " + best);';
  const body = [lang === "java" ? `int[] a = {${a.join(", ")}};` : `int a[] = {${a.join(", ")}};`, ...loop, pr].map((s) => ind + s).join("\n");
  return lang === "c" ? C_MAIN(body) : lang === "cpp" ? CPP_MAIN(body) : JAVA_MAIN(body);
}

function python(a: number[], mut: Mut): string {
  let loop: string[];
  if (mut === "resetZero") loop = ["best = cur = 0", "for v in a:", "    cur = max(0, cur + v)", "    best = max(best, cur)"];
  else if (mut === "maxElem") loop = ["best = max(a)"];
  else if (mut === "posSum") loop = ["best = sum(v for v in a if v > 0)"];
  else if (mut === "wholeSum") loop = ["best = sum(a)"];
  else loop = ["best = cur = a[0]", "for v in a[1:]:", mut === "noRestart" ? "    cur = cur + v" : "    cur = max(v, cur + v)", "    best = max(best, cur)"];
  return [`a = [${a.join(", ")}]`, ...loop, 'print("best =", best)'].join("\n");
}

function program(lang: Lang, a: number[], mut: Mut): string {
  return lang === "python" ? python(a, mut) : cLike(lang, a, mut);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-kadane",
  version: "1",
  nodeIds: ["algo.dc.max-subarray"],
  type: "output",
  subconcepts: ["kadane", "all-negative-case"],
  languages: LANGS,
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 1234);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const n = { easy: 6, medium: 7, hard: 8, exam_plus: 8 }[difficulty];
    const allNeg = difficulty === "exam_plus" && r.chance(0.4);
    // pick an array where the misreadings give at least three distinct wrong sums
    let a: number[] = [];
    for (let tries = 0; ; tries++) {
      if (tries > 60) return null;
      a = Array.from({ length: n }, () => (allNeg ? -r.int(1, 9) : r.int(-9, 9)));
      let cur = a[0], best = a[0], pre = a[0], pbest = a[0];
      for (let i = 1; i < n; i++) { cur = Math.max(a[i], cur + a[i]); best = Math.max(best, cur); pre += a[i]; pbest = Math.max(pbest, pre); }
      let z = 0, zb = 0;
      for (const v of a) { z = Math.max(0, z + v); zb = Math.max(zb, z); }
      const wrong = new Set([zb, Math.max(...a), a.filter((v) => v > 0).reduce((x, y) => x + y, 0), pbest, a.reduce((x, y) => x + y, 0)]);
      wrong.delete(best);
      if (wrong.size >= 3) break;
    }
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, a, null);
      lineTags[l] = tagLines(code[l]!, [["cur = (cur + a[i] > a[i])", "kadane"], ["cur = max(v, cur + v)", "kadane"], ["best = a[0]", "all-negative-case"], ["best = cur = a[0]", "all-negative-case"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, a, mm)]));
    return {
      params: { a },
      stem: `Kadane's algorithm on a = [${a.join(", ")}]: the running sum either extends or restarts at a[i]; best keeps the largest running sum seen (both start at a[0]). What is printed?`,
      difficulty,
      watchedVars: ["cur", "best"],
      code,
      lineTags,
      mutations: [
        { tag: "kadane-all-negative-zero", whyWrong: "This output resets the running sum to 0 and starts best at 0, which reports 0 (an empty subarray) when every element is negative; with negatives mixed in it can still match. Starting from a[0] handles all-negative input.", code: mut("resetZero") },
        { tag: "max-subarray-element-only", whyWrong: "This is just the largest single element. A longer contiguous run can have a bigger sum.", code: mut("maxElem") },
        { tag: "max-subarray-element-only", whyWrong: "This adds up all the positive elements, ignoring that the subarray must be contiguous (negatives in between count).", code: mut("posSum") },
        { tag: "kadane-no-restart", whyWrong: "This output never restarts the running sum, so it finds the best PREFIX sum. Kadane restarts at a[i] whenever the sum so far is smaller than a[i] alone.", code: mut("noRestart") },
      ].concat([
        { tag: "max-subarray-whole-array", whyWrong: "This is the sum of the whole array. The best subarray may leave out negative stretches at either end.", code: mut("wholeSum") },
      ]),
      explain: (answer) => `At each element: cur = max(a[i], cur + a[i]) — extend the current run or start fresh — and best = max(best, cur). Output: ${answer}`,
    };
  },
};
