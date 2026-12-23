/**
 * Output questions on using the Z-array to find the smallest period of a string: the first i (1 <= i < n) with
 * i + z[i] == n means s is made of its first i characters repeated (the last copy possibly cut short); if none,
 * the period is n. The program prints the Z-array and the period. Wrong options are executed mutations: the first
 * i with z[i] > 0 taken, the test requiring z[i] == i (a full second copy), and z computed only up to n − 1.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "anyMatch" | "fullCopy" | "shortScan";
type P = { s: string };

function program(lang: Lang, p: P, m: Mut): string {
  const test = m === "anyMatch" ? "z[i] > 0" : m === "fullCopy" ? "z[i] == i" : "i + z[i] == n";
  const lim = m === "shortScan" ? "n - 1" : "n";
  if (lang === "python") {
    return [
      `s = "${p.s}"`,
      "n = len(s)",
      "z = [0] * n",
      "for i in range(1, n):",
      `    while i + z[i] < ${lim} and s[z[i]] == s[i + z[i]]:`,
      "        z[i] += 1",
      `per = next((i for i in range(1, n) if ${test.replace("==", "==")}), n)`,
      'print(" ".join(map(str, z)), "period=" + str(per))',
    ].join("\n");
  }
  const java = lang === "java";
  const at = (i: string) => (java ? `s.charAt(${i})` : `s[${i}]`);
  const lines = [
    java ? `String s = "${p.s}";` : `std::string s = "${p.s}";`,
    `int n = ${p.s.length}, per = n;`,
    java ? "int[] z = new int[n];" : "std::vector<int> z(n, 0);",
    `for (int i = 1; i < n; i++) while (i + z[i] < ${lim} && ${at("z[i]")} == ${at("i + z[i]")}) z[i]++;`,
    `for (int i = 1; i < n; i++) if (${test}) { per = i; break; }`,
    java ? "StringBuilder o = new StringBuilder();" : "std::string o;",
    `for (int i = 0; i < n; i++) ${java ? 'o.append(i > 0 ? " " : "").append(z[i]);' : 'o += (i > 0 ? " " : "") + std::to_string(z[i]);'}`,
    java ? 'System.out.println(o + " period=" + per);' : 'std::cout << o << " period=" << per << std::endl;',
  ];
  return java ? javaProg(lines) : cppProg(lines, "", "#include <iostream>\n#include <string>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-z-period",
  version: "1",
  nodeIds: ["algo.pattern.z"],
  type: "output",
  subconcepts: ["z-array-definition", "z-box"],
  languages: LANGS3,
  seeds: 200, // the distinct-mutants filter keeps about a quarter of the seeds
  generate(seed) {
    const r = prng(seed + 5347);
    const difficulty = difficultyOf(seed);
    const unit = r.pick(["ab", "aab", "abc", "aba", "abb", "abac", "aabb", "abcb", "baab", "abaab"]);
    const reps = { easy: 2, medium: 2, hard: 3, exam_plus: 3 }[difficulty];
    const cut = r.int(0, unit.length - 1);
    const s = unit.repeat(reps) + unit.slice(0, cut);
    const n = s.length;
    const sim = (m: Mut) => {
      const lim = m === "shortScan" ? n - 1 : n;
      const z = Array(n).fill(0);
      for (let i = 1; i < n; i++) while (i + z[i] < lim && s[z[i]] === s[i + z[i]]) z[i]++;
      let per = n;
      for (let i = 1; i < n; i++) if (m === "anyMatch" ? z[i] > 0 : m === "fullCopy" ? z[i] === i : i + z[i] === n) { per = i; break; }
      return `${z.join(" ")} ${per}`;
    };
    const truth = sim(null);
    if (new Set((["anyMatch", "fullCopy", "shortScan"] as Mut[]).map(sim).filter((o) => o !== truth)).size < 3) return null;
    const p: P = { s };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["z[i] += 1", "z-array-definition"], ["z[i]++", "z-array-definition"], ["i + z[i] == n", "z-box"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `s = "${s}". z[i] is the length of the longest common prefix of s and s[i:] (z[0] = 0). The smallest period is the first i with i + z[i] = n (or n if none). The program prints the Z-array and the period. What is printed?`,
      difficulty,
      watchedVars: ["z", "i"],
      code,
      lineTags,
      mutations: [
        { tag: "z-definition-misread", whyWrong: "This output stops at the first i with any match (z[i] > 0). A period needs the match to run all the way to the end of s: i + z[i] = n.", code: mut("anyMatch") },
        { tag: "z-period-full-copy", whyWrong: "This output demands z[i] = i, a complete second copy right after the first. The last copy of the period may be cut short; i + z[i] = n is enough.", code: mut("fullCopy") },
        { tag: "z-offset-wrong", whyWrong: "This output stops each match one character before the end of s, so every z value touching the end is one short.", code: mut("shortScan") },
      ],
      explain: (answer) => `For i equal to the period, s[i:] matches s's prefix all the way to the end, so i + z[i] = n. Output: ${answer}`,
    };
  },
};
