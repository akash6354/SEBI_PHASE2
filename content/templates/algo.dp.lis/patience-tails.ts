/**
 * Output questions on the O(n log n) LIS method: tails[k] is the smallest possible last element of an increasing
 * subsequence of length k + 1; each x replaces the first tail >= x (lower bound) or is appended. The program prints
 * tails after each element and the LIS length. Wrong options are executed mutations: the first tail > x replaced
 * (upper bound: non-decreasing subsequences), tails never replaced (only appended), and always the LAST tail
 * replaced (treating tails as an actual subsequence).
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "upperBound" | "noReplace" | "replaceLast";
type P = { a: number[] };

function program(lang: Lang, p: P, m: Mut): string {
  const cmp = m === "upperBound" ? ">" : ">=";
  if (lang === "python") {
    return [
      `a = [${p.a.join(", ")}]`,
      "tails, out = [], []",
      "for x in a:",
      `    k = next((i for i, t in enumerate(tails) if t ${cmp} x), len(tails))`,
      "    if k == len(tails):",
      "        tails.append(x)",
      ...(m === "noReplace" ? [] : m === "replaceLast" ? ["    else:", "        tails[-1] = x"] : ["    else:", "        tails[k] = x"]),
      '    out.append(",".join(map(str, tails)))',
      'print(" ".join(out), "len=" + str(len(tails)))',
    ].join("\n");
  }
  const java = lang === "java";
  const size = java ? "tails.size()" : "(int) tails.size()";
  const get = (i: string) => (java ? `tails.get(${i})` : `tails[${i}]`);
  const replace = m === "noReplace" ? "" : m === "replaceLast" ? (java ? " else tails.set(tails.size() - 1, x);" : " else tails.back() = x;") : (java ? " else tails.set(k, x);" : " else tails[k] = x;");
  const lines = [
    java ? `int[] a = {${p.a.join(", ")}};` : `std::vector<int> a = {${p.a.join(", ")}};`,
    java ? "List<Integer> tails = new ArrayList<>();" : "std::vector<int> tails;",
    java ? "StringBuilder out = new StringBuilder();" : "std::string out;",
    "for (int x : a) {",
    `    int k = 0; while (k < ${size} && !(${get("k")} ${cmp} x)) k++;`,
    `    if (k == ${size}) tails.${java ? "add" : "push_back"}(x);${replace}`,
    `    ${java ? 'if (out.length() > 0) out.append(" ");' : 'if (!out.empty()) out += " ";'}`,
    `    for (int q = 0; q < ${size}; q++) ${java ? 'out.append(q > 0 ? "," : "").append(tails.get(q));' : 'out += (q > 0 ? "," : "") + std::to_string(tails[q]);'}`,
    "}",
    java ? 'System.out.println(out + " len=" + tails.size());' : 'std::cout << out << " len=" << tails.size() << std::endl;',
  ];
  return java ? javaProg(lines, "", "import java.util.ArrayList;\nimport java.util.List;") : cppProg(lines, "", "#include <iostream>\n#include <string>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-patience-tails",
  version: "1",
  nodeIds: ["algo.dp.lis"],
  type: "trace",
  subconcepts: ["lis-patience-nlogn", "lis-strict-vs-nondecreasing"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 8807);
    const difficulty = difficultyOf(seed);
    const n = { easy: 5, medium: 6, hard: 7, exam_plus: 8 }[difficulty];
    const a = Array.from({ length: n }, () => r.int(1, 9));
    if (new Set(a).size === n) a[r.int(2, n - 1)] = a[r.int(0, 1)]; // a repeat makes strictness matter
    const p: P = { a };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["t >= x", "lis-strict-vs-nondecreasing"], [">= x", "lis-strict-vs-nondecreasing"], ["tails[k] = x", "lis-patience-nlogn"], ["tails.set(k, x)", "lis-patience-nlogn"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Strictly increasing LIS of [${a.join(", ")}] with the "tails" method: for each x, replace the first tail >= x, or append x when no tail is >= x. The program prints tails after each element and the final length. What is printed?`,
      difficulty,
      watchedVars: ["tails", "x", "k"],
      code,
      lineTags,
      mutations: [
        { tag: "lis-strict-ignored", whyWrong: "This trace replaces the first tail > x, so an equal value is appended and extends the run. For a STRICTLY increasing subsequence an equal value must replace (>=).", code: mut("upperBound") },
        { tag: "lis-overwrite", whyWrong: "This trace never replaces a tail; it only appends. Lowering a tail is what keeps later, longer subsequences possible.", code: mut("noReplace") },
        { tag: "lis-tails-is-lis", whyWrong: "This trace always overwrites the LAST tail, as if tails had to stay an actual subsequence. tails[k] only records the best ending value for length k + 1; replacing an earlier tail is fine.", code: mut("replaceLast") },
      ],
      explain: (answer) => `tails stays sorted; each x lowers the first tail >= x (or extends the list), so the list's length is the LIS length. Output: ${answer}`,
    };
  },
};
