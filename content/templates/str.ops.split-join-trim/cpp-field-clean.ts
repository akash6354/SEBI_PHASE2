/**
 * Output questions (C++) on cleaning a delimited record by hand: the line is split on ',' keeping empty fields,
 * every field is trimmed of spaces at both ends, and the fields are joined again with '|'. The program prints the
 * number of fields and the rebuilt line. Wrong options are executed mutations: empty fields dropped while
 * splitting, ALL spaces removed instead of the ends only, and a separator written after every field.
 */
import { cppProg, programTemplate } from "@/lib/templates/kit";

type P = { line: string };

const WORDS = ["pay", "rent", "tax", "fee", "loan", "bond", "cash", "gold"];

function program(_lang: string, p: P, mut: string | null): string {
  const split = [
    "std::vector<std::string> splitKeep(const std::string& s, char sep) {",
    "    std::vector<std::string> parts;",
    "    std::string cur;",
    "    for (char ch : s) {",
    mut === "dropEmpty" ? "        if (ch == sep) { if (!cur.empty()) parts.push_back(cur); cur.clear(); }" : "        if (ch == sep) { parts.push_back(cur); cur.clear(); }",
    "        else cur += ch;",
    "    }",
    mut === "dropEmpty" ? "    if (!cur.empty()) parts.push_back(cur);" : "    parts.push_back(cur);",
    "    return parts;",
    "}",
  ];
  const trim = mut === "allSpaces"
    ? ["std::string trim(const std::string& s) {", "    std::string out;", "    for (char ch : s) if (ch != ' ') out += ch;", "    return out;", "}"]
    : ["std::string trim(const std::string& s) {", "    std::size_t i = 0, j = s.size();", "    while (i < j && s[i] == ' ') i++;", "    while (j > i && s[j - 1] == ' ') j--;", "    return s.substr(i, j - i);", "}"];
  const join = mut === "trailingSep"
    ? ['    for (const std::string& f : fields) out += trim(f) + "|";']
    : ["    for (std::size_t k = 0; k < fields.size(); k++) {", '        if (k > 0) out += "|";', "        out += trim(fields[k]);", "    }"];
  return cppProg([
    `std::vector<std::string> fields = splitKeep("${p.line}", ',');`,
    "std::string out;",
    ...join.map((l) => l.replace(/^ {4}/, "")),
    'std::cout << fields.size() << " " << out << std::endl;',
  ], [...split, ...trim].join("\n"), "#include <iostream>\n#include <string>\n#include <vector>");
}

export const template = programTemplate<P>({
  id: "tpl-cpp-field-clean",
  nodeIds: ["str.ops.split-join-trim"],
  type: "output",
  subconcepts: ["split-explicit-separator-empties", "strip-trim", "join"],
  languages: ["cpp"],
  salt: 9013,
  seeds: 160,
  build(r, difficulty) {
    const n = { easy: 3, medium: 4, hard: 5, exam_plus: 6 }[difficulty];
    const fields: string[] = [];
    for (let i = 0; i < n; i++) {
      if (i > 0 && r.chance(0.3)) { fields.push(""); continue; }
      const w = r.pick(WORDS);
      const inner = r.chance(0.4) ? w.slice(0, 2) + " " + w.slice(2) : w;
      fields.push(" ".repeat(r.int(0, 2)) + inner + " ".repeat(r.int(0, 2)));
    }
    const line = fields.join(",");
    if (!fields.includes("") || !fields.some((f) => f.trim().includes(" "))) return null;
    return { line };
  },
  program,
  stem: (p) => `C++: the record "${p.line}" is split on ',' (empty fields kept), every field is trimmed of spaces at both ends, and the fields are joined again with '|'. The program prints the number of fields and the rebuilt line. What is printed?`,
  watchedVars: ["fields", "out"],
  lineTags: [["if (ch == sep)", "split-explicit-separator-empties"], ["while (i < j && s[i] == ' ')", "strip-trim"], ['out += "|"', "join"]],
  mutations: () => [
    { mut: "dropEmpty", tag: "split-empties", whyWrong: "This output drops the empty fields while splitting. With an explicit separator, two commas in a row (or blanks between them) still form a field." },
    { mut: "allSpaces", tag: "trim-removes-inner", whyWrong: "This output removes every space. Trimming removes spaces only at the two ends; spaces inside a field stay." },
    { mut: "trailingSep", tag: "join-trailing-sep", whyWrong: "This output writes '|' after every field. A join puts the separator only between fields." },
  ],
  explain: (_p, answer) => `Splitting keeps every field (empty ones too), trimming cleans only the ends, and joining puts '|' between fields: ${answer}`,
});
