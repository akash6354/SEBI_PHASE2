/**
 * Output questions on splitting on an explicit separator, trimming and joining. The line is split on ',', each
 * piece is trimmed, the pieces are joined with '|', and the trimmed whole line is shown in brackets. The number
 * of pieces depends on the language's split: Python keeps every empty piece, Java's split drops TRAILING empty
 * strings, and C++ std::getline yields no piece after a final separator.
 * Wrong options are executed mutations: empty pieces filtered out, trim removing inner spaces too, trim on the
 * left end only, and a separator written after every piece.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "dropEmpty" | "trimInner" | "leftOnly" | "trailingSep";
type P = { s: string };

function program(lang: Lang, p: P, m: Mut): string {
  if (lang === "python") {
    const trim = m === "trimInner" ? 'x.replace(" ", "")' : m === "leftOnly" ? "x.lstrip()" : "x.strip()";
    const whole = m === "trimInner" ? 's.replace(" ", "")' : m === "leftOnly" ? "s.lstrip()" : "s.strip()";
    return [
      `s = "${p.s}"`,
      'parts = s.split(",")',
      ...(m === "dropEmpty" ? ["parts = [x for x in parts if x]"] : []),
      `clean = [${trim} for x in parts]`,
      `joined = ${m === "trailingSep" ? '"".join(x + "|" for x in clean)' : '"|".join(clean)'}`,
      `print(len(parts), joined, "[" + ${whole} + "]")`,
    ].join("\n");
  }
  if (lang === "java") {
    const trim = (x: string) => (m === "trimInner" ? `${x}.replace(" ", "")` : m === "leftOnly" ? `${x}.replaceAll("^ +", "")` : `${x}.trim()`);
    return javaProg([
      `String s = "${p.s}";`,
      'String[] raw = s.split(",");',
      "List<String> parts = new ArrayList<>();",
      `for (String x : raw) ${m === "dropEmpty" ? "if (!x.isEmpty()) " : ""}parts.add(x);`,
      "StringBuilder joined = new StringBuilder();",
      `for (int i = 0; i < parts.size(); i++) ${m === "trailingSep" ? `joined.append(${trim("parts.get(i)")}).append("|");` : `joined.append(i > 0 ? "|" : "").append(${trim("parts.get(i)")});`}`,
      `System.out.println(parts.size() + " " + joined + " [" + ${trim("s")} + "]");`,
    ], "", "import java.util.ArrayList;\nimport java.util.List;");
  }
  const helper = [
    "std::string trimBoth(const std::string &x) {",
    '    std::size_t b = x.find_first_not_of(\' \'), e = x.find_last_not_of(\' \');',
    '    return b == std::string::npos ? "" : x.substr(b, e - b + 1);',
    "}",
    "std::string trimLeft(const std::string &x) {",
    "    std::size_t b = x.find_first_not_of(' ');",
    '    return b == std::string::npos ? "" : x.substr(b);',
    "}",
    "std::string noSpaces(std::string x) {",
    "    x.erase(std::remove(x.begin(), x.end(), ' '), x.end());",
    "    return x;",
    "}",
  ].join("\n");
  const trim = m === "trimInner" ? "noSpaces" : m === "leftOnly" ? "trimLeft" : "trimBoth";
  return cppProg([
    `std::string s = "${p.s}";`,
    "std::vector<std::string> parts;",
    "std::istringstream in(s);",
    `for (std::string x; std::getline(in, x, ',');) ${m === "dropEmpty" ? "if (!x.empty()) " : ""}parts.push_back(x);`,
    "std::string joined;",
    `for (std::size_t i = 0; i < parts.size(); i++) ${m === "trailingSep" ? `joined += ${trim}(parts[i]) + "|";` : `joined += (i ? "|" : "") + ${trim}(parts[i]);`}`,
    `std::cout << parts.size() << " " << joined << " [" << ${trim}(s) << "]" << std::endl;`,
  ], helper, "#include <algorithm>\n#include <iostream>\n#include <sstream>\n#include <string>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-split-trim-join",
  version: "1",
  nodeIds: ["str.ops.split-join-trim"],
  type: "output",
  subconcepts: ["split-explicit-separator-empties", "java-split-regex", "join", "strip-trim"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 8231);
    const difficulty = difficultyOf(seed);
    const words = r.shuffle(["red", "ox", "tea", "go", "sun", "map", "ink", "jam"]);
    const k = { easy: 3, medium: 4, hard: 4, exam_plus: 5 }[difficulty];
    const pieces: string[] = [];
    for (let i = 0; i < k; i++) {
      const w = words[i];
      pieces.push(r.pick(["", " ", "  "]) + (r.chance(0.3) && i > 0 ? `${w} ${words[i + 3] ?? "x"}` : w) + r.pick(["", " "]));
      if (r.chance(0.35)) pieces.push(""); // an empty piece between separators
    }
    const s = " " + pieces.join(",") + (r.chance(0.5) ? "," : "") + r.pick(["", " "]);
    if (!pieces.includes("") && !s.trimEnd().endsWith(",")) return null; // empties must matter somewhere
    const p: P = { s };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [['split(",")', "split-explicit-separator-empties"], ["getline", "split-explicit-separator-empties"], ['"|".join', "join"], ['append(i > 0 ? "|"', "join"], ['(i ? "|"', "join"], ["strip()", "strip-trim"], ["trim()", "strip-trim"], ["trimBoth(s)", "strip-trim"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `s = "${s}". The program splits s on ",", trims each piece, joins the pieces with "|", and prints the number of pieces, the joined text, and the trimmed s in brackets. What is printed?`,
      difficulty,
      watchedVars: ["parts", "joined"],
      code,
      lineTags,
      mutations: [
        { tag: "split-empties", whyWrong: "This output drops the empty pieces. Splitting on an explicit separator keeps an empty string between two adjacent commas (only Java drops TRAILING empties, and getline stops after the last comma).", code: mut("dropEmpty") },
        { tag: "trim-removes-inner", whyWrong: "This output also removes the spaces inside pieces. strip/trim only removes whitespace at the two ends.", code: mut("trimInner") },
        { tag: "trim-one-side", whyWrong: "This output trims only the left end. strip/trim removes leading AND trailing whitespace.", code: mut("leftOnly") },
        { tag: "join-trailing-sep", whyWrong: "This output puts a separator after the last piece too. join places the separator only BETWEEN pieces.", code: mut("trailingSep") },
      ],
      explain: (answer, lang) => `${lang === "python" ? "Python's split keeps every empty piece, including one after a final comma." : lang === "java" ? "Java's split takes a regex and drops trailing empty strings." : "std::getline returns the pieces between commas; nothing follows a final comma."} Each piece is trimmed at both ends and the pieces are joined with "|" between them. Output: ${answer}`,
    };
  },
};
