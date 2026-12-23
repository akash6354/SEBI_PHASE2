/**
 * Output questions on the Z-array: z[i] is the length of the longest common prefix of s and s[i:], with
 * z[0] = 0 by convention. To find pattern p in t, build s = p + "$" + t; every i with z[i] == len(p) is a match
 * at text position i - len(p) - 1. The program prints the Z-array of s and the match positions.
 * Wrong options are executed mutations: z[0] set to len(s), matches reported at their position in s, and
 * partial matches (z[i] = len(p) − 1) accepted.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "z0n" | "offset" | "partial";
type P = { p: string; t: string };

function program(lang: Lang, v: P, m: Mut): string {
  const off = m === "offset" ? "i" : "i - k - 1";
  if (lang === "python") {
    return [
      `p, t = "${v.p}", "${v.t}"`,
      's = p + "$" + t',
      "n, k = len(s), len(p)",
      "z = [0] * n",
      ...(m === "z0n" ? ["z[0] = n"] : []),
      "for i in range(1, n):",
      "    while i + z[i] < n and s[z[i]] == s[i + z[i]]:",
      "        z[i] += 1",
      `hits = [${off} for i in range(n) if z[i] ${m === "partial" ? ">= k - 1" : "== k"} and i > k]`,
      'print(" ".join(map(str, z)), "hits=" + ",".join(map(str, hits)))',
    ].join("\n");
  }
  const java = lang === "java";
  const at = (i: string) => (java ? `s.charAt(${i})` : `s[${i}]`);
  const lines = [
    java ? `String s = "${v.p}" + "$" + "${v.t}";` : `std::string s = std::string("${v.p}") + "$" + "${v.t}";`,
    `int n = ${v.p.length + 1 + v.t.length}, k = ${v.p.length};`,
    java ? "int[] z = new int[n];" : "std::vector<int> z(n, 0);",
    ...(m === "z0n" ? ["z[0] = n;"] : []),
    `for (int i = 1; i < n; i++) while (i + z[i] < n && ${at("z[i]")} == ${at("i + z[i]")}) z[i]++;`,
    java ? "StringBuilder zs = new StringBuilder(), hits = new StringBuilder();" : "std::string zs, hits;",
    `for (int i = 0; i < n; i++) { ${java ? 'zs.append(i > 0 ? " " : "").append(z[i]);' : 'zs += (i > 0 ? " " : "") + std::to_string(z[i]);'} if (z[i] ${m === "partial" ? ">= k - 1" : "== k"} && i > k) ${java ? `hits.append(hits.length() > 0 ? "," : "").append(${off});` : `hits += (hits.empty() ? "" : ",") + std::to_string(${off});`} }`,
    java ? 'System.out.println(zs + " hits=" + hits);' : 'std::cout << zs << " hits=" << hits << std::endl;',
  ];
  return java ? javaProg(lines) : cppProg(lines, "", "#include <iostream>\n#include <string>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-z-array",
  version: "1",
  nodeIds: ["algo.pattern.z"],
  type: "output",
  subconcepts: ["z-array-definition", "z-pattern-concat"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 5011);
    const difficulty = difficultyOf(seed);
    const p = r.pick(["ab", "aa", "aba", "ba"]);
    const n = { easy: 5, medium: 6, hard: 7, exam_plus: 8 }[difficulty];
    const t = Array.from({ length: n }, () => r.pick(["a", "b"])).join("");
    if (!t.includes(p)) return null;
    const v: P = { p, t };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, v, null);
      lineTags[l] = tagLines(code[l]!, [["z[i] += 1", "z-array-definition"], ["z[i]++", "z-array-definition"], ['"$"', "z-pattern-concat"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, v, m)]));
    return {
      params: v,
      stem: `To find "${p}" in "${t}", the program builds s = "${p}$${t}" and its Z-array (z[i] = length of the longest common prefix of s and s[i:], z[0] = 0). Positions with z[i] equal to the pattern length are matches at i - len(p) - 1 in the text. It prints the Z-array and the match positions. What is printed?`,
      difficulty,
      watchedVars: ["z", "i"],
      code,
      lineTags,
      mutations: [
        { tag: "z-zero-convention", whyWrong: "This output sets z[0] to the length of s. By the convention used here z[0] is 0 (the whole string trivially matches itself).", code: mut("z0n") },
        { tag: "z-offset-wrong", whyWrong: "This output reports the match position inside s. Subtract len(p) + 1 (the pattern and the '$') to get the position in the text.", code: mut("offset") },
        { tag: "z-definition-misread", whyWrong: "This output also accepts z[i] = len(p) − 1, a match missing its last character. z[i] is the length of the common prefix; only z[i] == len(p) means the whole pattern matches there.", code: mut("partial") },
      ],
      explain: (answer) => `The '$' (not in either string) keeps every z value at most len(p) in the text part; z[i] == len(p) marks a full match. Output: ${answer}`,
    };
  },
};
