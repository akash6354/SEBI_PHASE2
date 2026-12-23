/**
 * Complexity questions on choosing the Master-theorem case for T(n) = a·T(n/b) + n^d: compare a with b^d — a < b^d
 * gives Θ(n^d) (case "root"), a == b^d gives Θ(n^d log n) ("equal"), a > b^d gives Θ(n^(log_b a)) ("leaves").
 * The program prints b^d and the case for three recurrences. Wrong options are executed mutations: a compared with
 * b instead of b^d, a compared with d, and the outcomes of the two unequal cases swapped.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "vsB" | "vsD" | "swapped";
type P = { recs: [number, number, number][] };

function program(lang: Lang, p: P, m: Mut): string {
  const rhs = m === "vsB" ? "b" : m === "vsD" ? "d" : "bd";
  const [lt, gt] = m === "swapped" ? ["leaves", "root"] : ["root", "leaves"];
  if (lang === "python") {
    return [
      "out = []",
      `for a, b, d in [${p.recs.map(([a, b, d]) => `(${a}, ${b}, ${d})`).join(", ")}]:`,
      "    bd = b ** d",
      `    case = "${lt}" if a < ${rhs} else "equal" if a == ${rhs} else "${gt}"`,
      '    out.append(f"{bd}:{case}")',
      'print(" ".join(out))',
    ].join("\n");
  }
  const java = lang === "java";
  const lines = [
    java ? `int[][] recs = {${p.recs.map((x) => `{${x.join(", ")}}`).join(", ")}};` : `int recs[][3] = {${p.recs.map((x) => `{${x.join(", ")}}`).join(", ")}};`,
    java ? "StringBuilder out = new StringBuilder();" : "std::string out;",
    "for (auto &rc : recs) {".replace("auto &rc", java ? "int[] rc" : "auto &rc"),
    "    int a = rc[0], b = rc[1], d = rc[2], bd = 1;",
    "    for (int i = 0; i < d; i++) bd *= b;",
    `    ${java ? "String" : "std::string"} c = a < ${rhs} ? "${lt}" : a == ${rhs} ? "equal" : "${gt}";`,
    `    ${java ? 'out.append(out.length() > 0 ? " " : "").append(bd).append(":").append(c);' : 'out += (out.empty() ? "" : " ") + std::to_string(bd) + ":" + c;'}`,
    "}",
    java ? "System.out.println(out);" : "std::cout << out << std::endl;",
  ];
  return java ? javaProg(lines) : cppProg(lines, "", "#include <iostream>\n#include <string>");
}

export const template: Template = {
  id: "tpl-master-case",
  version: "1",
  nodeIds: ["lang.complexity.recurrences-master"],
  type: "complexity",
  subconcepts: ["master-theorem-cases", "common-recurrences"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 1801);
    const difficulty = difficultyOf(seed);
    const opts: [number, number, number][] = [[1, 2, 0], [2, 2, 1], [4, 2, 1], [3, 2, 1], [8, 2, 2], [2, 2, 2], [4, 2, 2], [9, 3, 2], [3, 3, 1], [7, 2, 2], [8, 2, 3], [2, 4, 1], [16, 4, 2], [1, 3, 1]];
    const recs = r.shuffle(opts).slice(0, 3);
    const cs = new Set(recs.map(([a, b, d]) => Math.sign(a - b ** d)));
    if (cs.size < 2 && difficulty !== "easy") return null;
    const p: P = { recs };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["b ** d", "master-theorem-cases"], ["bd *= b", "master-theorem-cases"], ['"equal"', "common-recurrences"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `For T(n) = a·T(n/b) + n^d with (a, b, d) = ${recs.map((x) => `(${x.join(", ")})`).join(", ")}, the program computes b^d and classifies each by the Master theorem: a < b^d → "root" (Θ(n^d)), a = b^d → "equal" (Θ(n^d log n)), a > b^d → "leaves" (Θ(n^log_b a)). It prints b^d:case for each. What is printed?`,
      difficulty,
      watchedVars: ["a", "b", "d", "bd"],
      code,
      lineTags,
      mutations: [
        { tag: "master-case-misapplied", whyWrong: "This output compares a with b. The Master theorem compares the number of subproblems a with b^d, the factor by which the per-level work shrinks.", code: mut("vsB") },
        { tag: "master-compare-exponent", whyWrong: "This output compares a with the exponent d. The comparison is between a and b^d (equivalently log_b a and d).", code: mut("vsD") },
        { tag: "master-cases-swapped", whyWrong: "This output swaps the two unequal cases. If a < b^d the work shrinks down the tree, so the ROOT dominates; if a > b^d the leaves dominate.", code: mut("swapped") },
      ],
      explain: (answer) => `Compare a with b^d for each recurrence: smaller → root dominates, equal → every level costs the same (extra log n), larger → the leaves dominate. Output: ${answer}`,
    };
  },
};
