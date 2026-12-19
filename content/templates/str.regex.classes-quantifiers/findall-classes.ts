/**
 * Output questions on character classes and quantifiers: four findall-style lines, each applying one pattern to
 * its own string and printing every (non-overlapping, left-to-right) match:
 *   1. [0-9]+ — runs of digits;           2. [^0-9]+ — runs of non-digits (negated class);
 *   3. [0-9]{2,3} without anchors — takes 2–3 digits at a time, even out of a longer run;
 *   4. a.c — the dot matches any single character (except newline).
 * Python uses re.findall; Java loops Matcher.find(). Wrong options are executed mutations, one per line: single
 * digits instead of runs, the negated class read as the listed characters, a bounded quantifier treated as if it
 * rejected longer runs (word boundaries added), and the dot treated as a literal dot.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type P = { s1: string; s2: string; s3: string; s4: string };
type Mut = null | "plusIgnored" | "negationMisread" | "boundedWhole" | "dotLiteral";

/** Regex sources (as the regex engine sees them). */
function pats(mut: Mut): [string, string, string, string] {
  return [
    mut === "plusIgnored" ? "[0-9]" : "[0-9]+",
    mut === "negationMisread" ? "[0-9]+" : "[^0-9]+",
    mut === "boundedWhole" ? "\\b[0-9]{2,3}\\b" : "[0-9]{2,3}",
    mut === "dotLiteral" ? "a\\.c" : "a.c",
  ];
}

function java(p: P, mut: Mut): string {
  const ps = pats(mut).map((x) => x.replace(/\\/g, "\\\\"));
  const ss = [p.s1, p.s2, p.s3, p.s4];
  return [
    "import java.util.*;",
    "import java.util.regex.*;",
    "public class Main {",
    "    static String all(String pat, String s) {",
    "        Matcher m = Pattern.compile(pat).matcher(s);",
    "        List<String> out = new ArrayList<>();",
    "        while (m.find()) out.add(m.group());",
    '        return out.isEmpty() ? "-" : String.join("|", out);',
    "    }",
    "    public static void main(String[] args) {",
    ...ps.map((pt, i) => `        System.out.println("${i + 1}: " + all("${pt}", "${ss[i]}"));`),
    "    }",
    "}",
  ].join("\n");
}

function python(p: P, mut: Mut): string {
  const ps = pats(mut);
  const ss = [p.s1, p.s2, p.s3, p.s4];
  return [
    "import re",
    "def all_(pat, s):",
    "    out = re.findall(pat, s)",
    '    return "|".join(out) if out else "-"',
    ...ps.map((pt, i) => `print("${i + 1}:", all_(r"${pt}", "${ss[i]}"))`),
  ].join("\n");
}

function program(lang: Lang, p: P, mut: Mut): string {
  return lang === "python" ? python(p, mut) : java(p, mut);
}

const LANGS: Lang[] = ["python", "java"];
const LET = "bdefghkmnpqrstuvwxyz"; // no 'a' or 'c', so line 4 is controlled

export const template: Template = {
  id: "tpl-re-findall-classes",
  version: "1",
  nodeIds: ["str.regex.classes-quantifiers"],
  type: "output",
  subconcepts: ["char-class", "negated-class", "quantifiers-star-plus-question", "bounded-quantifier", "dot-wildcard"],
  languages: LANGS,
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 1717);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const L = () => LET[r.int(0, LET.length - 1)];
    const D = (n: number) => Array.from({ length: n }, (_, i) => String(i === 0 ? r.int(1, 9) : r.int(0, 9))).join("");
    // 1: digit runs of varied length separated by letters
    const s1 = L() + D(r.int(2, 3)) + L() + D(1) + L() + L() + D(r.int(2, 4));
    // 2: alternating letter runs and digit runs, starting with letters
    const s2 = L() + L() + D(r.int(1, 2)) + L() + (difficulty === "easy" ? "" : L()) + D(1) + L();
    // 3: one long run (4–7 digits) plus a short isolated run
    const longLen = { easy: 4, medium: 5, hard: 6, exam_plus: 7 }[difficulty];
    const s3 = D(r.int(2, 3)) + " " + D(longLen) + " " + D(1);
    // 4: a.c against a literal dot, another character, and a non-match
    const mids = r.shuffle(["b", "x", "-", "9"]).slice(0, 2);
    const s4 = r.shuffle([`a${mids[0]}c`, "a.c", `a${mids[1]}c`, "ac", "abbc"]).join(" ");
    const p: P = { s1, s2, s3, s4 };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["[0-9]+", "quantifiers-star-plus-question"], ["[^0-9]+", "negated-class"], ["{2,3}", "bounded-quantifier"], ["a.c", "dot-wildcard"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, p, mm)]));
    return {
      params: p,
      stem: `Each line prints all matches (left to right, joined by |, or - if none): [0-9]+ in "${s1}", [^0-9]+ in "${s2}", [0-9]{2,3} in "${s3}", and a.c in "${s4}". What is printed?`,
      difficulty,
      watchedVars: ["out"],
      code,
      lineTags,
      mutations: [
        { tag: "plus-ignored", whyWrong: "Line 1 here lists single digits. The + makes [0-9]+ match a whole run of consecutive digits.", code: mut("plusIgnored") },
        { tag: "negation-misread", whyWrong: "Line 2 here lists the digit runs. The ^ inside [^0-9] negates the class, so it matches runs of characters that are NOT digits.", code: mut("negationMisread") },
        { tag: "bounded-whole-word", whyWrong: "Line 3 here skips the long run. Without anchors, {2,3} happily takes 3 digits, then the next 2–3, out of a longer run.", code: mut("boundedWhole") },
        { tag: "dot-literal", whyWrong: "Line 4 here only finds 'a.c'. An unescaped dot matches ANY single character, so every a?c with exactly one character between a and c matches.", code: mut("dotLiteral") },
      ],
      explain: (answer) => "[0-9]+ takes maximal digit runs; [^0-9]+ takes maximal runs of non-digits; [0-9]{2,3} grabs three digits when it can, then continues after them; a.c needs exactly one character (any) between a and c. Output:\n" + answer,
    };
  },
};
