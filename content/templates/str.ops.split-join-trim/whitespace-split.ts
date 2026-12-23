/**
 * Output questions on splitting on whitespace vs on one space (Python, Java). Python: s.split() splits on runs of
 * whitespace and drops leading/trailing empties; s.split(" ") splits on EACH single space and keeps empty strings.
 * Java: s.trim().split("\\s+") behaves like Python's split(); s.split(" ") splits on each space but drops trailing
 * empty strings. The program prints both piece counts and the pieces joined with "|". Wrong options print what
 * each misreading predicts.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { MEDIUM_SEEDS, difficultyOf, javaProg, literal } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type P = { s: string };

function program(lang: Lang, p: P): string {
  if (lang === "python") return [`s = "${p.s}"`, "a, b = s.split(), s.split(\" \")", 'print(len(a), len(b), "|".join(a), "|".join(b))'].join("\n");
  return javaProg([`String s = "${p.s}";`, 'String[] a = s.trim().split("\\\\s+"), b = s.split(" ");', 'System.out.println(a.length + " " + b.length + " " + String.join("|", a) + " " + String.join("|", b));']);
}

const LANGS: Lang[] = ["python", "java"];

export const template: Template = {
  id: "tpl-whitespace-split",
  version: "1",
  nodeIds: ["str.ops.split-join-trim"],
  type: "output",
  subconcepts: ["split-default-whitespace", "split-explicit-separator-empties", "java-split-regex"],
  languages: LANGS,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 3121);
    const difficulty = difficultyOf(seed);
    const words = r.shuffle(["ab", "cd", "x", "yz", "pq", "m"]).slice(0, { easy: 2, medium: 3, hard: 3, exam_plus: 4 }[difficulty]);
    const gap = () => " ".repeat(r.int(1, 3));
    const s = (r.chance(0.6) ? " ".repeat(r.int(1, 2)) : "") + words.join(gap()) + " ".repeat(r.int(1, 2)); // a trailing space separates Java's split from Python's
    if (!/ {2}/.test(s) && !s.startsWith(" ") && !s.endsWith(" ")) return null;
    const p: P = { s };
    const code: Partial<Record<Lang, string>> = { python: program("python", p), java: program("java", p) };
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {
      python: tagLines(code.python!, [["s.split()", "split-default-whitespace"], ['s.split(" ")', "split-explicit-separator-empties"]]),
      java: tagLines(code.java!, [["\\\\s+", "java-split-regex"], ['split(" ")', "split-explicit-separator-empties"]]),
    };
    const a = s.trim().split(/\s+/);
    const pyB = s.split(" ");
    const jB = [...pyB]; while (jB.length > 1 && jB[jB.length - 1] === "") jB.pop();
    const line = (b: string[]) => `${a.length} ${b.length} ${a.join("|")} ${b.join("|")}`;
    const per = (py: string, j: string) => ({ python: literal("python", py), java: literal("java", j) });
    return {
      params: p,
      stem: `s = "${s}" (spaces shown as typed). Python prints len(s.split()), len(s.split(" ")) and both lists joined with "|"; Java does the same with s.trim().split("\\\\s+") and s.split(" "). What is printed?`,
      difficulty,
      watchedVars: ["a", "b"],
      code,
      lineTags,
      mutations: [
        { tag: "split-empties", whyWrong: "This output gives the single-space split no empty strings. Splitting on one space separates at EVERY space, so two spaces in a row (or a leading space) produce an empty string.", code: per(line(a), line(a)) },
        { tag: "java-split-confused", whyWrong: "This output treats the two languages alike for trailing spaces. Java's split drops TRAILING empty strings; Python's split(\" \") keeps them.", code: per(line(jB), line(pyB)) },
        { tag: "trim-removes-inner", whyWrong: "This output treats the whitespace split as if it also glued the words together (all spaces removed). split() only uses the spaces as separators.", code: per(`1 ${pyB.length} ${a.join("")} ${pyB.join("|")}`, `1 ${jB.length} ${a.join("")} ${jB.join("|")}`) },
      ],
      explain: (answer, lang) => `${lang === "python" ? "split() uses runs of whitespace and ignores the ends; split(\" \") cuts at every single space, keeping empty strings." : "trim().split(\"\\\\s+\") gives just the words; split(\" \") cuts at every space and then drops trailing empty strings (leading ones stay)."} Output: ${answer}`,
    };
  },
};
