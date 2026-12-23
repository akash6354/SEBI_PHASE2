/**
 * Output questions on backreferences, word boundaries and repeated groups: three findall-style lines:
 *   1. (\w)\1 — a character immediately repeated (whole match printed);  2. \bW\b — W as a whole word only;
 *   3. (ab)+ — the whole repeated run (group 0), and a fourth line printing group 1 of the same pattern, which
 *   holds only the LAST repetition.
 * Wrong options are executed mutations: \1 replaced by any second character, the word boundaries dropped, and
 * the group-1 line printing the whole match.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { MEDIUM_SEEDS, difficultyOf } from "@/lib/templates/kit";
import { findAllProgram } from "@/lib/templates/regex";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "anyPair" | "noBoundary" | "groupWhole";
type P = { t1: string; w: string; t2: string; t3: string };

function program(lang: Lang, p: P, m: Mut): string {
  return findAllProgram(lang as "python" | "java", [
    { pat: m === "anyPair" ? "(\\w)\\w" : "(\\w)\\1", text: p.t1, group: 0 },
    { pat: m === "noBoundary" ? p.w : `\\b${p.w}\\b`, text: p.t2 },
    { pat: "(ab)+", text: p.t3, group: 0 },
    { pat: "(ab)+", text: p.t3, group: m === "groupWhole" ? 0 : 1 },
  ]);
}

const LANGS: Lang[] = ["python", "java"];

export const template: Template = {
  id: "tpl-regex-backref-boundary",
  version: "1",
  nodeIds: ["str.regex.anchors-groups"],
  type: "output",
  subconcepts: ["backreference", "word-boundary", "capture-groups"],
  languages: LANGS,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 5419);
    const difficulty = difficultyOf(seed);
    const t1 = r.shuffle(["book", "keep", "ball", "tree", "moon", "add", "sky", "pass"]).slice(0, difficulty === "easy" ? 2 : 3).join(" ");
    const w = r.pick(["cat", "art", "on"]);
    const t2 = r.shuffle([w, `${w}s`, `con${w}`, w, `${w}.`, `b${w}x`]).slice(0, 4).join(" ");
    if (!t2.split(" ").some((x) => x === w || x === `${w}.`)) return null;
    const t3 = r.pick(["ab", "abab", "ababab"]) + "x" + r.pick(["ab", "abab"]) + r.pick(["", "a", "b"]);
    const p: P = { t1, w, t2, t3 };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["\\1", "backreference"], ["\\b", "word-boundary"], ["group(1)", "capture-groups"], ["m.group(1)", "capture-groups"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Four lines, each listing matches left to right ("-" if none): (\\w)\\1 in "${t1}"; \\b${w}\\b in "${t2}"; (ab)+ in "${t3}" (whole match); and group 1 of (ab)+ in "${t3}". What is printed?`,
      difficulty,
      watchedVars: [],
      code,
      lineTags,
      mutations: [
        { tag: "backref-misread", whyWrong: "This output lets \\1 match any character. \\1 must repeat exactly what group 1 captured, so only doubled characters match.", code: mut("anyPair") },
        { tag: "anchor-ignored", whyWrong: `This output drops the word boundaries, so "${w}" inside longer words matches too. \\b requires a non-word character (or the end) on each side.`, code: mut("noBoundary") },
        { tag: "group-numbering", whyWrong: "This output prints the whole match for group 1. A repeated group keeps only its LAST repetition, here 'ab'.", code: mut("groupWhole") },
      ],
      explain: (answer) => `\\1 repeats the captured character; \\b marks a word edge; a quantified group's capture is its last repetition. Output:\n${answer}`,
    };
  },
};
