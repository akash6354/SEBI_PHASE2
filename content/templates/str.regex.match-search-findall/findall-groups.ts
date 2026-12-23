/**
 * Output questions on what each search call returns when the pattern has a capture group (Python re; Java
 * Matcher). Line 1: findall with one group returns only the GROUP text (Java: group(1) in a find loop). Line 2:
 * match anchors at the start, so it fails unless the string begins with a match. Line 3: search finds the first
 * match anywhere and prints its group. Line 4: findall with the group made non-capturing (?:...) returns whole
 * matches. Wrong options are executed mutations: findall returning whole matches for line 1, match searching
 * anywhere, and search returning the last match.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { MEDIUM_SEEDS, difficultyOf, javaProg } from "@/lib/templates/kit";
import { javaLit, pyRaw } from "@/lib/templates/regex";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "wholeMatches" | "matchAnywhere" | "searchLast" | "ncCaptures";
type P = { s: string; key: string };

function program(lang: Lang, p: P, m: Mut): string {
  const pat = `${p.key}(\\d+)`;
  const nc = m === "ncCaptures" ? pat : `${p.key}(?:\\d+)`;
  if (lang === "python") {
    return [
      "import re",
      `s = "${p.s}"`,
      `print(",".join(${m === "wholeMatches" ? `x.group(0) for x in re.finditer(${pyRaw(pat)}, s)` : `re.findall(${pyRaw(pat)}, s)`}) or "-")`,
      `mm = re.${m === "matchAnywhere" ? "search" : "match"}(${pyRaw(pat)}, s)`,
      'print(mm.group(1) if mm else "None")',
      m === "searchLast" ? `ss = list(re.finditer(${pyRaw(pat)}, s))[-1]` : `ss = re.search(${pyRaw(pat)}, s)`,
      'print(ss.group(1) if ss else "None")',
      `print(",".join(re.findall(${pyRaw(nc)}, s)) or "-")`,
    ].join("\n");
  }
  return javaProg([
    `String s = "${p.s}";`,
    `Pattern pt = Pattern.compile(${javaLit(pat)});`,
    "Matcher a = pt.matcher(s);",
    "List<String> all = new ArrayList<>();",
    `while (a.find()) all.add(a.group(${m === "wholeMatches" ? 0 : 1}));`,
    'System.out.println(all.isEmpty() ? "-" : String.join(",", all));',
    "Matcher b = pt.matcher(s);",
    `System.out.println(b.${m === "matchAnywhere" ? "find" : "lookingAt"}() ? b.group(1) : "None");`,
    "Matcher c = pt.matcher(s);",
    m === "searchLast" ? 'String last = "None"; while (c.find()) last = c.group(1); System.out.println(last);' : 'System.out.println(c.find() ? c.group(1) : "None");',
    `Matcher d = Pattern.compile(${javaLit(nc)}).matcher(s);`,
    "List<String> whole = new ArrayList<>();",
    `while (d.find()) whole.add(d.group(${m === "ncCaptures" ? 1 : 0}));`,
    'System.out.println(whole.isEmpty() ? "-" : String.join(",", whole));',
  ], "", "import java.util.ArrayList;\nimport java.util.List;\nimport java.util.regex.Matcher;\nimport java.util.regex.Pattern;");
}

const LANGS: Lang[] = ["python", "java"];

export const template: Template = {
  id: "tpl-regex-findall-groups",
  version: "1",
  nodeIds: ["str.regex.match-search-findall"],
  type: "output",
  subconcepts: ["re-findall-groups", "re-match-start-only", "re-search-anywhere"],
  languages: LANGS,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 1567);
    const difficulty = difficultyOf(seed);
    const key = r.pick(["id", "no", "v", "pg"]);
    const parts = Array.from({ length: { easy: 2, medium: 3, hard: 3, exam_plus: 4 }[difficulty] }, () => `${key}${r.int(1, 999)}`);
    const startsWith = r.chance(0.5);
    const s = (startsWith ? "" : r.pick(["x ", "ref ", "see "])) + parts.join(r.pick([" ", ", ", ";"]));
    const p: P = { s, key };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["re.findall", "re-findall-groups"], ["a.group(1)", "re-findall-groups"], ["re.match", "re-match-start-only"], ["lookingAt", "re-match-start-only"], ["re.search", "re-search-anywhere"], ["c.find()", "re-search-anywhere"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `s = "${s}", pattern ${key}(\\d+). The program prints: all matches as findall returns them (Java: group(1) of each find); group 1 of a match at the START (re.match / lookingAt) or None; group 1 of the first match anywhere (re.search / find); and all matches of ${key}(?:\\d+). What is printed?`,
      difficulty,
      watchedVars: [],
      code,
      lineTags,
      mutations: [
        { tag: "findall-group-return", whyWrong: "This output gives whole matches for the first line. When the pattern has one capture group, findall returns just the group's text.", code: mut("wholeMatches") },
        { tag: "match-searches-anywhere", whyWrong: "This output lets re.match (lookingAt) find a match later in the string. It only tries at position 0.", code: mut("matchAnywhere") },
        { tag: "noncapturing-misread", whyWrong: "This output treats (?:...) as a capture group, so the last line shows only the digits. (?:...) groups without capturing, so findall returns whole matches.", code: mut("ncCaptures") },
        { tag: "search-returns-last", whyWrong: "This output gives the LAST match for re.search / find. They stop at the first match.", code: mut("searchLast") },
      ],
      explain: (answer) => `With a capture group findall returns the groups; match only tries at the start${startsWith ? " (and s starts with a match)" : " (s does not start with one)"}; search returns the first match; (?:...) does not capture, so findall returns whole matches. Output:\n${answer}`,
    };
  },
};
