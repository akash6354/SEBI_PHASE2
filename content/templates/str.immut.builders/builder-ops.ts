/**
 * Output questions on building a string with a mutable buffer: Java StringBuilder, a C++ std::string
 * (mutable in place) and a Python list of characters. The buffer starts as a copy of x, gets t appended,
 * a '-' inserted at index i, and is reversed in place; then the buffer and the ORIGINAL x are printed.
 * Wrong options are executed mutations: the in-place reverse treated as returning a discarded copy, the
 * original string shown as changed, and the insert placed one position later.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "noReverse" | "origChanged" | "insertLate" | "appendLost";
type P = { x: string; t: string; i: number };

function program(lang: Lang, p: P, m: Mut): string {
  const i = m === "insertLate" ? p.i + 1 : p.i;
  if (lang === "python") {
    return [
      `x = "${p.x}"`,
      "buf = list(x)",
      ...(m === "appendLost" ? [] : [`buf.extend("${p.t}")`]),
      `buf.insert(${i}, "-")`,
      ...(m === "noReverse" ? [] : ["buf.reverse()"]),
      'r = "".join(buf)',
      `print(r, ${m === "origChanged" ? "r" : "x"})`,
    ].join("\n");
  }
  if (lang === "java") {
    return javaProg([
      `String x = "${p.x}";`,
      "StringBuilder sb = new StringBuilder(x);",
      ...(m === "appendLost" ? [] : [`sb.append("${p.t}");`]),
      `sb.insert(${i}, "-");`,
      ...(m === "noReverse" ? [] : ["sb.reverse();"]),
      "String r = sb.toString();",
      `System.out.println(r + " " + ${m === "origChanged" ? "r" : "x"});`,
    ]);
  }
  return cppProg([
    `const std::string x = "${p.x}";`,
    "std::string sb = x;",
    ...(m === "appendLost" ? [] : [`sb += "${p.t}";`]),
    `sb.insert(${i}, "-");`,
    ...(m === "noReverse" ? [] : ["std::reverse(sb.begin(), sb.end());"]),
    `std::cout << sb << " " << ${m === "origChanged" ? "sb" : "x"} << std::endl;`,
  ], "", "#include <algorithm>\n#include <iostream>\n#include <string>");
}

const WORDS = ["plan", "grid", "stack", "mango", "cloud", "frost", "brick", "lemon", "tiger", "pearl"];

export const template: Template = {
  id: "tpl-builder-ops",
  version: "1",
  nodeIds: ["str.immut.builders"],
  type: "output",
  subconcepts: ["stringbuilder-mutable", "string-immutable", "cpp-string-mutable", "python-join"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 3391);
    const difficulty = difficultyOf(seed);
    const x = r.pick(WORDS);
    const t = r.pick(["ab", "xy", "07", "qz", "k", "mn"]);
    const i = r.int(1, x.length + t.length - 1);
    const p: P = { x, t, i };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["reverse", "stringbuilder-mutable"], ["new StringBuilder", "string-immutable"], ["std::string sb", "cpp-string-mutable"], ['"".join', "python-join"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `A mutable buffer starts as a copy of x = "${x}"; "${t}" is appended, "-" is inserted at index ${i}, and the buffer is reversed in place. The program prints the buffer and then x. What is printed?`,
      difficulty,
      watchedVars: ["sb", "buf", "x"],
      code,
      lineTags,
      mutations: [
        { tag: "builder-returns-copy", whyWrong: "This output skips the reversal, as if reverse() returned a reversed copy that was thrown away. It reverses the buffer in place.", code: mut("noReverse") },
        { tag: "strings-mutable", whyWrong: `This output shows x changed too. The buffer is a separate copy; x is still "${x}".`, code: mut("origChanged") },
        { tag: "zero-vs-one-indexing", whyWrong: `This output inserts "-" one place later. insert(${i}, ...) puts it BEFORE the character now at index ${i} (0-based).`, code: mut("insertLate") },
        { tag: "builder-append-lost", whyWrong: `This output leaves out "${t}". append/extend/+= change the buffer in place, so "${t}" stays in it.`, code: mut("appendLost") },
      ],
      explain: (answer) => `After the append the buffer is "${x + t}"; inserting at ${i} gives "${(x + t).slice(0, i)}-${(x + t).slice(i)}", which is then reversed in place. x itself never changes. Output: ${answer}`,
    };
  },
};
