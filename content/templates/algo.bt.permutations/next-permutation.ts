/**
 * Output questions on stepping to the next permutation in lexicographic order: find the last i with a[i] < a[i+1];
 * find the last j > i with a[j] > a[i]; swap them; reverse the suffix after i. Applied repeatedly from a start
 * arrangement, the program prints the next few permutations. Wrong options are executed mutations: the suffix
 * not reversed, the FIRST larger element after i swapped instead of the last, and the leftmost ascent used
 * instead of the rightmost.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "noReverse" | "firstLarger" | "leftAscent";
type P = { a: number[]; steps: number };

function program(lang: Lang, p: P, m: Mut): string {
  const n = p.a.length;
  if (lang === "python") {
    const pickJ = m === "firstLarger" ? "j = next(x for x in range(i + 1, n) if a[x] > a[i])" : "j = max(x for x in range(i + 1, n) if a[x] > a[i])";
    const fix = m === "noReverse" ? [] : ["    a[i + 1:] = a[i + 1:][::-1]"];
    const findI = m === "leftAscent" ? "    i = min((x for x in range(n - 1) if a[x] < a[x + 1]), default=-1)" : "    i = max((x for x in range(n - 1) if a[x] < a[x + 1]), default=-1)";
    return [
      `a, n, out = [${p.a.join(", ")}], ${n}, []`,
      `for _ in range(${p.steps}):`,
      findI,
      "    if i < 0:",
      "        break",
      `    ${pickJ}`,
      "    a[i], a[j] = a[j], a[i]",
      ...fix,
      '    out.append("".join(map(str, a)))',
      'print(" ".join(out))',
    ].join("\n");
  }
  const java = lang === "java";
  const jLoop = m === "firstLarger" ? `int j = i + 1; while (!(a[j] > a[i])) j++;` : `int j = ${n} - 1; while (!(a[j] > a[i])) j--;`;
  const fix = m === "noReverse" ? "" : `for (int x = i + 1, y = ${n} - 1; x < y; x++, y--) { int u = a[x]; a[x] = a[y]; a[y] = u; }`;
  const findI = m === "leftAscent" ? `int i = 0; while (i < ${n} - 1 && !(a[i] < a[i + 1])) i++; if (i == ${n} - 1) i = -1;` : `int i = ${n} - 2; while (i >= 0 && !(a[i] < a[i + 1])) i--;`;
  const lines = [
    java ? `int[] a = {${p.a.join(", ")}};` : `int a[] = {${p.a.join(", ")}};`,
    java ? "StringBuilder out = new StringBuilder();" : "std::string out;",
    `for (int s = 0; s < ${p.steps}; s++) {`,
    `    ${findI}`,
    "    if (i < 0) break;",
    `    ${jLoop}`,
    "    int t = a[i]; a[i] = a[j]; a[j] = t;",
    `    ${fix}`,
    `    ${java ? 'if (out.length() > 0) out.append(" ");' : 'if (!out.empty()) out += " ";'}`,
    `    for (int x = 0; x < ${n}; x++) ${java ? "out.append(a[x]);" : "out += std::to_string(a[x]);"}`,
    "}",
    java ? "System.out.println(out);" : "std::cout << out << std::endl;",
  ];
  return java ? javaProg(lines) : cppProg(lines, "", "#include <iostream>\n#include <string>");
}

export const template: Template = {
  id: "tpl-next-permutation",
  version: "1",
  nodeIds: ["algo.bt.permutations"],
  type: "trace",
  subconcepts: ["permutation-order", "permutation-swap-method"],
  languages: LANGS3,
  seeds: 72, // about 60% of the starts give three distinct wrong traces
  generate(seed) {
    const r = prng(seed + 3851);
    const difficulty = difficultyOf(seed);
    const n = { easy: 3, medium: 4, hard: 4, exam_plus: 5 }[difficulty];
    const a = r.shuffle(Array.from({ length: n }, (_, i) => i + 1));
    const steps = r.int(2, 3);
    const p: P = { a, steps };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["a[x] < a[x + 1]", "permutation-order"], ["!(a[i] < a[i + 1])", "permutation-order"], ["a[i], a[j] = a[j], a[i]", "permutation-swap-method"], ["int t = a[i]", "permutation-swap-method"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Starting from ${a.join("")}, the program applies "next permutation" ${steps} times (find the last i with a[i] < a[i+1]; swap a[i] with the last later element larger than it; reverse everything after i) and prints each result. It stops early at the last permutation. What is printed?`,
      difficulty,
      watchedVars: ["a", "i", "j"],
      code,
      lineTags,
      mutations: [
        { tag: "perm-swap-lexicographic", whyWrong: "This output skips the final reversal. After the swap the suffix is in descending order; reversing it makes it the smallest possible, which gives the very next permutation.", code: mut("noReverse") },
        { tag: "perm-used-check-wrong", whyWrong: "This output swaps a[i] with the FIRST later element larger than it. It must be the smallest such element, which (the suffix being descending) is the LAST one.", code: mut("firstLarger") },
        { tag: "perm-count-wrong", whyWrong: "This output changes the LEFTMOST ascent. The next permutation changes as little as possible, which means the rightmost position i with a[i] < a[i+1]; changing further left skips many permutations.", code: mut("leftAscent") },
      ],
      explain: (answer) => `Each step makes the smallest possible increase: the rightmost ascent is raised by the next larger value, and the tail is reset to ascending order. Output: ${answer}`,
    };
  },
};
