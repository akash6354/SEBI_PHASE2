/**
 * Output questions on multi-way selection on strings.
 *   Java: switch on a String with case labels; a case without break falls through into the next one; default is
 *   placed between cases.
 *   C++: switch cannot take a std::string, so the program switches on the first character (a char).
 *   Python: match/case never falls through; `case "x" | "y":` groups alternatives; `case _:` is the default.
 * For each word the program appends what its branch records. Wrong options print what each misreading predicts.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg, literal } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type P = { words: string[] };

// branch table shared by all three programs: red → "R" then falls into green → "G" (break); blue → "B" (break);
// anything else → default "D", which (in Java/C++) sits before "blue" and falls into it.
function program(lang: Lang, p: P): string {
  if (lang === "python") {
    return [
      "out = []",
      `for w in [${p.words.map((w) => `"${w}"`).join(", ")}]:`,
      "    match w:",
      '        case "red":',
      '            out.append("RG")',
      '        case "green":',
      '            out.append("G")',
      '        case "blue" | "navy":',
      '            out.append("B")',
      "        case _:",
      '            out.append("D")',
      'print(" ".join(out))',
    ].join("\n");
  }
  if (lang === "java") {
    return javaProg([
      "StringBuilder sb = new StringBuilder();",
      `for (String w : new String[] {${p.words.map((w) => `"${w}"`).join(", ")}}) {`,
      '    if (sb.length() > 0) sb.append(" ");',
      "    switch (w) {",
      '        case "red": sb.append("R");',
      '        case "green": sb.append("G"); break;',
      '        default: sb.append("D");',
      '        case "blue": case "navy": sb.append("B"); break;',
      "    }",
      "}",
      "System.out.println(sb);",
    ]);
  }
  return cppProg([
    "std::string out;",
    `for (std::string w : {${p.words.map((w) => `"${w}"`).join(", ")}}) {`,
    '    if (!out.empty()) out += " ";',
    "    switch (w[0]) {",
    "        case 'r': out += \"R\"; [[fallthrough]];",
    "        case 'g': out += \"G\"; break;",
    "        default: out += \"D\"; [[fallthrough]];",
    "        case 'b': case 'n': out += \"B\"; break;",
    "    }",
    "}",
    "std::cout << out << std::endl;",
  ], "", "#include <iostream>\n#include <string>");
}

export const template: Template = {
  id: "tpl-string-switch",
  version: "1",
  nodeIds: ["lang.control.switch"],
  type: "output",
  subconcepts: ["switch-fallthrough", "switch-default-position", "python-match", "switch-case-types"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 9091);
    const difficulty = difficultyOf(seed);
    const pool = ["red", "green", "blue", "navy", "pink", "teal", "red", "gold"];
    const words = r.shuffle(pool).slice(0, { easy: 3, medium: 4, hard: 5, exam_plus: 6 }[difficulty]);
    if (!words.includes("red")) words[0] = "red";
    if (!words.some((w) => !["red", "green", "blue", "navy"].includes(w))) words[words.length - 1] = "pink";
    if (!words.includes("navy")) words[1] = "navy"; // the | pattern must matter
    const p: P = { words };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p);
      lineTags[l] = tagLines(code[l]!, [['case "red": sb.append("R");', "switch-fallthrough"], ["[[fallthrough]]", "switch-fallthrough"], ["default:", "switch-default-position"], ["match w:", "python-match"], ["switch (w[0])", "switch-case-types"]]);
    }
    const cls = (w: string) => (w === "red" ? "red" : w === "green" ? "green" : w === "blue" || w === "navy" ? "blue" : "other");
    const truthC: Record<string, string> = { red: "RG", green: "G", blue: "B", other: "DB" };
    const truthPy: Record<string, string> = { red: "RG", green: "G", blue: "B", other: "D" };
    const line = (t: Record<string, string>) => words.map((w) => t[cls(w)]).join(" ");
    const cj = (t: Record<string, string>) => ({ cpp: literal("cpp", line(t)), java: literal("java", line(t)) });
    const py = (t: Record<string, string>) => ({ python: literal("python", line(t)) });
    const navyAsOther = (t: Record<string, string>) => words.map((w) => (w === "navy" ? t.other : t[cls(w)])).join(" ");
    return {
      params: p,
      stem: `For each word in [${words.join(", ")}] a multi-way branch records letters: red → R and then falls into green's branch (G); green → G; blue/navy → B; anything else → the default branch D, which in Java/C++ sits just before blue's label and has no break (Python's match records just D, or RG for red). What is printed?`,
      difficulty,
      watchedVars: ["w", "out"],
      code,
      lineTags,
      mutations: [
        { tag: "missing-break-switch", whyWrong: "This output stops each case at its own label. Without break, Java/C++ continue into the next label's statements: red records R and then G; the default records D and then B.", code: cj({ red: "R", green: "G", blue: "B", other: "D" }) },
        { tag: "switch-default-last", whyWrong: "This output treats the default as if it were the last label, so nothing follows it. The default here sits before blue's label and falls into it.", code: cj({ red: "RG", green: "G", blue: "B", other: "D" }) },
        { tag: "switch-stacked-labels-misread", whyWrong: "This output lets only the first of two stacked labels select the branch, so navy goes to the default. case \"blue\": case \"navy\": (case 'b': case 'n':) are two entry points to the same statements.", code: { cpp: literal("cpp", navyAsOther(truthC)), java: literal("java", navyAsOther(truthC)) } },
        { tag: "python-match-fallthrough", whyWrong: "This output lets Python's match fall through to the following cases. A match statement runs exactly one case block.", code: py({ red: "RGGBD", green: "GBD", blue: "BD", other: "D" }) },
        { tag: "match-or-pattern-misread", whyWrong: "This output treats case \"blue\" | \"navy\" as matching only \"blue\". | inside a case pattern means either alternative matches.", code: { python: literal("python", navyAsOther(truthPy)) } },
        { tag: "match-wildcard-misread", whyWrong: "This output lets case _ match nothing. The wildcard _ matches any value not caught by an earlier case.", code: py({ red: "RG", green: "G", blue: "B", other: "" }) },
      ],
      explain: (answer, lang) => (lang === "python" ? "match runs exactly one case; | groups alternatives; case _ catches the rest." : "Execution starts at the matching label and runs on until a break; the default label is just another entry point.") + ` Output: ${answer}`,
    };
  },
};
