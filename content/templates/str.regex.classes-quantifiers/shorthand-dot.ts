/**
 * Output questions on shorthand classes, negated classes, the dot and +: four findall-style lines:
 *   1. \d+ — runs of digits;  2. \w+ — runs of letters, digits and underscore;  3. a.c — 'a', ANY one character,
 *   'c';  4. [^aeiou ]+ — runs of characters that are neither vowels nor spaces.
 * Wrong options are executed mutations of the patterns: + dropped from \d+ (one digit per match), the dot
 * escaped (a literal '.'), the negated class read as a positive one, and \w taken as letters only.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { MEDIUM_SEEDS, difficultyOf } from "@/lib/templates/kit";
import { findAllProgram } from "@/lib/templates/regex";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "noPlus" | "dotLiteral" | "negation" | "wordLetters";
type P = { t1: string; t2: string; t3: string; t4: string };

const pats = (m: Mut) => [
  m === "noPlus" ? "\\d" : "\\d+",
  m === "wordLetters" ? "[A-Za-z]+" : "\\w+",
  m === "dotLiteral" ? "a\\.c" : "a.c",
  m === "negation" ? "[aeiou ]+" : "[^aeiou ]+",
];

function program(lang: Lang, p: P, m: Mut): string {
  const ps = pats(m);
  return findAllProgram(lang as "python" | "java", [{ pat: ps[0], text: p.t1 }, { pat: ps[1], text: p.t2 }, { pat: ps[2], text: p.t3 }, { pat: ps[3], text: p.t4 }]);
}

const LANGS: Lang[] = ["python", "java"];

export const template: Template = {
  id: "tpl-regex-shorthand-dot",
  version: "1",
  nodeIds: ["str.regex.classes-quantifiers"],
  type: "output",
  subconcepts: ["shorthand-classes", "dot-wildcard", "negated-class", "quantifiers-star-plus-question"],
  languages: LANGS,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 3709);
    const difficulty = difficultyOf(seed);
    const word = () => r.pick(["ab", "x", "car", "dot", "mi", "zen", "op"]);
    const t1 = `${word()}${r.int(1, 999)}-${r.int(10, 99)}${word()}${r.int(0, 9)}`;
    const t2 = `${word()}_${r.int(1, 9)} ${word()}.${word()}${difficulty === "easy" ? "" : `!${word()}${r.int(1, 9)}`}`;
    const mids = r.shuffle(["b", ".", "x", "-", "c"]).slice(0, 3);
    const t3 = mids.map((ch) => `a${ch}c`).join(" ") + (r.chance(0.5) ? " ac" : "");
    if (!t3.includes("a.c")) return null; // the literal-dot mutant must still find something different
    const t4 = r.pick(["strong idea", "cat bus", "rhythm and blues", "try it", "sky blue", "dry ice"]);
    const p: P = { t1, t2, t3, t4 };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["\\d+", "quantifiers-star-plus-question"], ["\\w+", "shorthand-classes"], ["a.c", "dot-wildcard"], ["[^aeiou ]+", "negated-class"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Each line prints every match (left to right, comma-separated, "-" if none): \\d+ in "${t1}", \\w+ in "${t2}", a.c in "${t3}", and [^aeiou ]+ in "${t4}". What is printed?`,
      difficulty,
      watchedVars: [],
      code,
      lineTags,
      mutations: [
        { tag: "plus-ignored", whyWrong: "This output matches one digit at a time. + repeats the class, so \\d+ takes the whole run of digits.", code: mut("noPlus") },
        { tag: "dot-literal", whyWrong: "This output treats . as a literal dot. Unescaped, . matches any single character (except a newline).", code: mut("dotLiteral") },
        { tag: "negation-misread", whyWrong: "This output reads [^aeiou ] as 'a vowel or a space'. ^ as the first character inside [ ] NEGATES the class.", code: mut("negation") },
        { tag: "word-class-letters-only", whyWrong: "This output treats \\w as letters only. \\w also matches digits and the underscore.", code: mut("wordLetters") },
      ],
      explain: (answer) => `\\d is a digit, \\w a letter/digit/underscore, . any character, and [^...] anything not listed; + takes the longest run. Output:\n${answer}`,
    };
  },
};
