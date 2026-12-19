/**
 * Output questions on match vs search vs fullmatch: for four strings and one pattern, print whether the pattern
 * matches at the START (Python re.match / Java lookingAt), ANYWHERE (re.search / find) and the WHOLE string
 * (re.fullmatch / Java matches). The strings are built so that one matches fully, one only at the start (extra
 * text after), one only in the middle, and one not at all.
 * Wrong options are executed mutations: match treated as search, fullmatch/matches treated as search, and
 * match treated as requiring the whole string.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type P = { pat: string; strs: string[] };
type Mut = null | "matchAnywhere" | "fullAsSearch" | "matchWhole";

function java(p: P, mut: Mut): string {
  const M = mut === "matchAnywhere" ? "find" : mut === "matchWhole" ? "matches" : "lookingAt";
  const F = mut === "fullAsSearch" ? "find" : "matches";
  return [
    "import java.util.regex.*;",
    "public class Main {",
    "    public static void main(String[] args) {",
    `        Pattern p = Pattern.compile("${p.pat}");`,
    `        String[] strs = {${p.strs.map((s) => `"${s}"`).join(", ")}};`,
    "        for (String s : strs) {",
    `            int m = p.matcher(s).${M}() ? 1 : 0;`,
    "            int f = p.matcher(s).find() ? 1 : 0;",
    `            int w = p.matcher(s).${F}() ? 1 : 0;`,
    '            System.out.println(s + " " + m + " " + f + " " + w);',
    "        }",
    "    }",
    "}",
  ].join("\n");
}

function python(p: P, mut: Mut): string {
  const M = mut === "matchAnywhere" ? "search" : mut === "matchWhole" ? "fullmatch" : "match";
  const F = mut === "fullAsSearch" ? "search" : "fullmatch";
  return [
    "import re",
    `pat = r"${p.pat}"`,
    `for s in [${p.strs.map((s) => `"${s}"`).join(", ")}]:`,
    `    m = 1 if re.${M}(pat, s) else 0`,
    "    f = 1 if re.search(pat, s) else 0",
    `    w = 1 if re.${F}(pat, s) else 0`,
    '    print(s, m, f, w)',
  ].join("\n");
}

function program(lang: Lang, p: P, mut: Mut): string {
  return lang === "python" ? python(p, mut) : java(p, mut);
}

const LANGS: Lang[] = ["python", "java"];

type Kind = { pat: string; tok: (r: ReturnType<typeof prng>) => string; junk: string[] };
const KINDS: Kind[] = [
  { pat: "[0-9]+", tok: (r) => String(r.int(10, 9999)), junk: ["ab", "x", "kg", "rs"] },
  { pat: "[A-Z][a-z]+", tok: (r) => r.pick(["Pune", "Delhi", "Agra", "Goa", "Surat", "Patna"]), junk: ["9x", "-", "42", "_1"] },
  { pat: "[a-z]+[0-9]", tok: (r) => r.pick(["ab", "id", "user", "tx", "log"]) + String(r.int(0, 9)), junk: ["XY", "--", "Q", "#"] },
  { pat: "[a-z]{3}", tok: (r) => r.pick(["abc", "sql", "csv", "api", "xml"]), junk: ["12", "A", "-", "Z9"] },
];

export const template: Template = {
  id: "tpl-re-match-search-full",
  version: "1",
  nodeIds: ["str.regex.match-search-findall"],
  type: "output",
  subconcepts: ["re-match-start-only", "re-search-anywhere", "re-fullmatch", "java-matches-whole"],
  languages: LANGS,
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 1313);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const k = KINDS[Math.floor(seed / 4) % KINDS.length]; // every pattern appears at every difficulty
    const j1 = r.pick(k.junk), j2 = r.pick(k.junk), j3 = r.pick(k.junk);
    const full = k.tok(r), start = k.tok(r) + j1, mid = j2 + k.tok(r), none = j3 + (difficulty === "exam_plus" ? r.pick(k.junk) : "");
    const strs = r.shuffle([full, start, mid, none]);
    if (new Set(strs).size !== 4) return null;
    const p: P = { pat: k.pat, strs };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["re.match", "re-match-start-only"], ["lookingAt", "re-match-start-only"], ["re.search", "re-search-anywhere"], ["find()", "re-search-anywhere"], ["fullmatch", "re-fullmatch"], ["matches()", "java-matches-whole"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, p, mm)]));
    return {
      params: p,
      stem: `For the pattern ${k.pat} and the strings ${strs.map((s) => `"${s}"`).join(", ")}, the program prints each string followed by 1/0 for: a match at the start (re.match / lookingAt), a match anywhere (re.search / find), and a match of the whole string (re.fullmatch / matches). What is printed?`,
      difficulty,
      watchedVars: ["m", "f", "w"],
      code,
      lineTags,
      mutations: [
        { tag: "match-searches-anywhere", whyWrong: `This output lets re.match (Java lookingAt) find the pattern anywhere. It only tries at the start, so "${mid}" gives 0 in the first column.`, code: mut("matchAnywhere") },
        { tag: "fullmatch-vs-search", whyWrong: `This output treats fullmatch (Java matches) like search. It needs the WHOLE string to match, so "${start}" and "${mid}" give 0 in the last column.`, code: mut("fullAsSearch") },
        { tag: "match-requires-whole", whyWrong: `This output makes re.match (lookingAt) require the whole string. It only anchors at the start; text after the match is allowed, so "${start}" gives 1 in the first column.`, code: mut("matchWhole") },
      ],
      explain: (answer) => "match/lookingAt succeeds when the pattern matches a prefix; search/find succeeds if it matches anywhere; fullmatch/matches succeeds only if the entire string matches. Output:\n" + answer,
    };
  },
};
