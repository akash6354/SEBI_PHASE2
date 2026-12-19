/**
 * Output questions on anchors, groups and alternation (Python re / Java regex), three lines:
 *   1. ([A-Z]+)-([0-9]+) — for every match print group 1 ":" group 2;
 *   2. ^W1|W2$ — alternation has the LOWEST precedence, so this means (^W1) or (W2$); 1/0 for four strings;
 *   3. ^[0-9]+$ — anchored at both ends, so only an all-digit string matches; 1/0 for three strings.
 * Wrong options are executed mutations, one per line: group 0 (the whole match) taken as group 1, the alternation
 * read as ^(W1|W2)$, and the anchors ignored.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type P = { text: string; w1: string; w2: string; alt: string[]; nums: string[] };
type Mut = null | "groupZero" | "altScope" | "anchorIgnored";

function java(p: P, mut: Mut): string {
  const g = mut === "groupZero" ? ["0", "1"] : ["1", "2"];
  const alt = mut === "altScope" ? `^(${p.w1}|${p.w2})$` : `^${p.w1}|${p.w2}$`;
  const num = mut === "anchorIgnored" ? "[0-9]+" : "^[0-9]+$";
  return [
    "import java.util.regex.*;",
    "public class Main {",
    "    static int has(String pat, String s) { return Pattern.compile(pat).matcher(s).find() ? 1 : 0; }",
    "    public static void main(String[] args) {",
    `        Matcher m = Pattern.compile("([A-Z]+)-([0-9]+)").matcher("${p.text}");`,
    '        StringBuilder s1 = new StringBuilder("1:");',
    `        while (m.find()) s1.append(' ').append(m.group(${g[0]})).append(':').append(m.group(${g[1]}));`,
    "        System.out.println(s1);",
    '        StringBuilder s2 = new StringBuilder("2:");',
    `        for (String s : new String[]{${p.alt.map((x) => `"${x}"`).join(", ")}}) s2.append(' ').append(has("${alt}", s));`,
    "        System.out.println(s2);",
    '        StringBuilder s3 = new StringBuilder("3:");',
    `        for (String s : new String[]{${p.nums.map((x) => `"${x}"`).join(", ")}}) s3.append(' ').append(has("${num}", s));`,
    "        System.out.println(s3);",
    "    }",
    "}",
  ].join("\n");
}

function python(p: P, mut: Mut): string {
  const g = mut === "groupZero" ? ["0", "1"] : ["1", "2"];
  const alt = mut === "altScope" ? `^(${p.w1}|${p.w2})$` : `^${p.w1}|${p.w2}$`;
  const num = mut === "anchorIgnored" ? "[0-9]+" : "^[0-9]+$";
  return [
    "import re",
    `pairs = [m.group(${g[0]}) + ":" + m.group(${g[1]}) for m in re.finditer(r"([A-Z]+)-([0-9]+)", "${p.text}")]`,
    'print("1:", *pairs)',
    `print("2:", *[1 if re.search(r"${alt}", s) else 0 for s in [${p.alt.map((x) => `"${x}"`).join(", ")}]])`,
    `print("3:", *[1 if re.search(r"${num}", s) else 0 for s in [${p.nums.map((x) => `"${x}"`).join(", ")}]])`,
  ].join("\n");
}

function program(lang: Lang, p: P, mut: Mut): string {
  return lang === "python" ? python(p, mut) : java(p, mut);
}

const LANGS: Lang[] = ["python", "java"];
const PAIRS: [string, string][] = [["buy", "sell"], ["bid", "ask"], ["ipo", "fpo"], ["cat", "dog"], ["red", "blue"], ["up", "down"]];
const UP = "ABCDEFGHJKLMNPRSTUVWXYZ";

export const template: Template = {
  id: "tpl-re-anchors-groups",
  version: "1",
  nodeIds: ["str.regex.anchors-groups"],
  type: "output",
  subconcepts: ["capture-groups", "alternation-precedence", "anchors-caret-dollar"],
  languages: LANGS,
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 6868);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const code1 = () => Array.from({ length: r.int(2, 3) }, () => UP[r.int(0, UP.length - 1)]).join("") + "-" + String(r.int(1, 999));
    const nCodes = difficulty === "easy" ? 1 : 2;
    const text = Array.from({ length: nCodes }, code1).join(" and ") + (difficulty === "exam_plus" ? " ref x-9" : "");
    const [w1, w2] = r.pick(PAIRS);
    const alt = r.shuffle([`${w1}${r.pick(["fish", "ter", "s", "ly"])}`, `${r.pick(["hot", "my", "re", "top"])}${w2}`, w2, `x${w1}y`]);
    const nums = r.shuffle([`${r.int(10, 999)}${r.pick(["ab", "x", "kg"])}`, String(r.int(10, 9999)), `${r.pick(["id", "no", "q"])}${r.int(10, 999)}`]);
    const p: P = { text, w1, w2, alt, nums };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["group(1)", "capture-groups"], [`^${w1}|${w2}$`, "alternation-precedence"], ["^[0-9]+$", "anchors-caret-dollar"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, p, mm)]));
    return {
      params: p,
      stem: `Line 1 prints group 1 ":" group 2 for every match of ([A-Z]+)-([0-9]+) in "${text}". Line 2 prints 1/0 for whether ^${w1}|${w2}$ is found in ${alt.map((s) => `"${s}"`).join(", ")}. Line 3 prints 1/0 for whether ^[0-9]+$ is found in ${nums.map((s) => `"${s}"`).join(", ")}. What is printed?`,
      difficulty,
      watchedVars: ["m"],
      code,
      lineTags,
      mutations: [
        { tag: "group-numbering", whyWrong: "Line 1 here prints group 0 and group 1. Group 0 is the whole match; the first parenthesised group is group 1 and the second is group 2.", code: mut("groupZero") },
        { tag: "alternation-scope", whyWrong: `Line 2 here reads the pattern as ^(${w1}|${w2})$. | has the lowest precedence, so ^${w1}|${w2}$ means "starts with ${w1}" OR "ends with ${w2}".`, code: mut("altScope") },
        { tag: "anchor-ignored", whyWrong: "Line 3 here ignores the anchors. ^ and $ force the digits to span the whole string, so strings with letters do not match.", code: mut("anchorIgnored") },
      ],
      explain: (answer) => `Groups are numbered from 1 by their opening parentheses (group 0 is the whole match). Alternation splits the whole pattern, so ^${w1}|${w2}$ is (^${w1}) | (${w2}$). ^…$ requires the entire string to match. Output:\n${answer}`,
    };
  },
};
