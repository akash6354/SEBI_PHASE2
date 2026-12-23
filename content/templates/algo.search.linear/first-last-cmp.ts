/**
 * Output questions on linear search: the first occurrence of x (stopping at it) with the number of comparisons
 * made, and the last occurrence found by a full scan. Wrong options are executed mutations: no early exit
 * (always n comparisons and the last match reported as "first"), the first-search reporting the last match,
 * and comparisons counted as the index instead of index + 1.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "noExit" | "lastAsFirst" | "cmpIndex";
type P = { a: number[]; x: number };

function program(lang: Lang, p: P, m: Mut): string {
  if (lang === "python") {
    const loop = m === "noExit"
      ? ["for i in range(len(a)):", "    cmp += 1", "    if a[i] == x:", "        first = i"]
      : m === "lastAsFirst"
        ? ["for i in range(len(a)):", "    if a[i] == x:", "        first = i", "        cmp = i + 1"]
        : ["for i in range(len(a)):", "    cmp += 1", "    if a[i] == x:", "        first = i", "        break"];
    return [
      `a, x = [${p.a.join(", ")}], ${p.x}`,
      "first, cmp, last = -1, 0, -1",
      ...loop,
      ...(m === "cmpIndex" ? ["cmp -= 1"] : []),
      "for i in range(len(a)):",
      "    if a[i] == x:",
      "        last = i",
      'print(f"first={first} cmp={cmp} last={last}")',
    ].join("\n");
  }
  const java = lang === "java";
  const n = p.a.length;
  const loop = m === "noExit"
    ? `for (int i = 0; i < ${n}; i++) { cmp++; if (a[i] == x) first = i; }`
    : m === "lastAsFirst"
      ? `for (int i = 0; i < ${n}; i++) if (a[i] == x) { first = i; cmp = i + 1; }`
      : `for (int i = 0; i < ${n}; i++) { cmp++; if (a[i] == x) { first = i; break; } }`;
  const lines = [
    java ? `int[] a = {${p.a.join(", ")}};` : `std::vector<int> a = {${p.a.join(", ")}};`,
    `int x = ${p.x}, first = -1, cmp = 0, last = -1;`,
    loop,
    ...(m === "cmpIndex" ? ["cmp--;"] : []),
    `for (int i = 0; i < ${n}; i++) if (a[i] == x) last = i;`,
    java ? 'System.out.println("first=" + first + " cmp=" + cmp + " last=" + last);' : 'std::cout << "first=" << first << " cmp=" << cmp << " last=" << last << std::endl;',
  ];
  return java ? javaProg(lines) : cppProg(lines, "", "#include <iostream>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-linear-first-last",
  version: "1",
  nodeIds: ["algo.search.linear"],
  type: "output",
  subconcepts: ["linear-search-steps", "linear-search-comparisons", "linear-search-early-exit"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 1999);
    const difficulty = difficultyOf(seed);
    const n = { easy: 6, medium: 7, hard: 8, exam_plus: 9 }[difficulty];
    const a = Array.from({ length: n }, () => r.int(1, 6));
    const x = r.pick(a);
    if (a.indexOf(x) === a.lastIndexOf(x)) return null; // two occurrences so first and last differ
    if (a.lastIndexOf(x) === n - 1) return null; // otherwise "no early exit" and "last as first" print the same
    const p: P = { a, x };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["break", "linear-search-early-exit"], ["cmp += 1", "linear-search-comparisons"], ["cmp++", "linear-search-comparisons"], ["last = i", "linear-search-steps"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `a = [${a.join(", ")}], x = ${x}. A linear search scans from the left, counting comparisons, and stops at the first match; a second full scan records the last match. What is printed?`,
      difficulty,
      watchedVars: ["i", "cmp", "first", "last"],
      code,
      lineTags,
      mutations: [
        { tag: "linear-early-exit-misplaced", whyWrong: "This output never stops early, so it makes all comparisons and ends on the last match. The first search breaks as soon as it finds x.", code: mut("noExit") },
        { tag: "linear-first-vs-last", whyWrong: "This output reports the last match as the first. Without stopping, later matches overwrite earlier ones.", code: mut("lastAsFirst") },
        { tag: "linear-count-wrong", whyWrong: "This count gives the index of the match. Finding x at index i takes i + 1 comparisons (indices 0..i).", code: mut("cmpIndex") },
      ],
      explain: (answer) => `x first appears at index ${a.indexOf(x)}, found after ${a.indexOf(x) + 1} comparisons; the full scan ends on index ${a.lastIndexOf(x)}. Output: ${answer}`,
    };
  },
};
