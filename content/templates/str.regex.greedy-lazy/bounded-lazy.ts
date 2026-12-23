/**
 * Output questions on bounded and lazy quantifiers: four findall-style lines on runs of digits and bracketed text:
 *   1. \d{2,4} greedy — as many digits as possible (up to 4) each time;  2. \d{2,4}? lazy — as few as possible (2);
 *   3. \[.*\] greedy — from the first [ to the LAST ];  4. \[.*?\] lazy — each bracket pair separately.
 * Wrong options are executed mutations: the greedy patterns made lazy, the lazy patterns made greedy, and {2,4}
 * read as exactly 2.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { MEDIUM_SEEDS, difficultyOf } from "@/lib/templates/kit";
import { findAllProgram } from "@/lib/templates/regex";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "allLazy" | "allGreedy" | "exactLow";
type P = { d: string; b: string };

function program(lang: Lang, p: P, m: Mut): string {
  const g = (pat: string) => (m === "allLazy" ? pat.replace(/(\}|\*)(?!\?)/, "$1?") : pat);
  const lz = (pat: string) => (m === "allGreedy" ? pat.replace("?", "") : pat);
  return findAllProgram(lang as "python" | "java", [
    { pat: m === "exactLow" ? "\\d{2}" : g("\\d{2,4}"), text: p.d },
    { pat: m === "exactLow" ? "\\d{2}" : lz("\\d{2,4}?"), text: p.d },
    { pat: g("\\[.*\\]"), text: p.b },
    { pat: lz("\\[.*?\\]"), text: p.b },
  ]);
}

const LANGS: Lang[] = ["python", "java"];

export const template: Template = {
  id: "tpl-regex-bounded-lazy",
  version: "1",
  nodeIds: ["str.regex.greedy-lazy"],
  type: "output",
  subconcepts: ["greedy-quantifier", "lazy-quantifier", "greedy-backtracking"],
  languages: LANGS,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 6829);
    const difficulty = difficultyOf(seed);
    const run = () => Array.from({ length: r.int(3, { easy: 6, medium: 7, hard: 9, exam_plus: 11 }[difficulty]) }, () => r.int(0, 9)).join("");
    const d = `${run()}x${run()}`;
    const words = r.shuffle(["a", "b1", "cc", "d-e", "f"]);
    const b = `${words[0]} [${words[1]}] ${words[2]} [${words[3]}]${r.chance(0.5) ? ` [${words[4]}]` : ""}`;
    const p: P = { d, b };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["{2,4}?", "lazy-quantifier"], ["{2,4}", "greedy-quantifier"], [".*\\\\]", "greedy-backtracking"], [".*\\]", "greedy-backtracking"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Four lines, each listing all matches left to right: \\d{2,4} in "${d}", \\d{2,4}? in "${d}", \\[.*\\] in "${b}", and \\[.*?\\] in "${b}". What is printed?`,
      difficulty,
      watchedVars: [],
      code,
      lineTags,
      mutations: [
        { tag: "greedy-shortest", whyWrong: "This output treats the greedy quantifiers as lazy. Without ?, {2,4} and * take as MUCH as they can while the rest still matches.", code: mut("allLazy") },
        { tag: "lazy-longest", whyWrong: "This output treats the lazy quantifiers as greedy. A trailing ? makes the quantifier take as LITTLE as possible.", code: mut("allGreedy") },
        { tag: "bounded-quantifier-misread", whyWrong: "This output reads {2,4} as exactly 2. {m,n} allows any count from m to n; greedy takes up to n.", code: mut("exactLow") },
      ],
      explain: (answer) => `Greedy {2,4} grabs 4 digits when it can; lazy {2,4}? stops at 2. Greedy .* runs to the last ']' and backtracks only as far as needed; lazy .*? stops at the first ']'. Output:\n${answer}`,
    };
  },
};
