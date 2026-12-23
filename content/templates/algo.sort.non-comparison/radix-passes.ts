/**
 * Output questions on LSD radix sort of 3-digit numbers: one stable bucket pass per digit, ones first, then tens,
 * then hundreds; the array is printed after each pass. Wrong options are executed mutations: passes run from the
 * most significant digit (MSD order without recursion), each pass collecting buckets in reverse insertion order
 * (not stable), and the passes stopping after the tens digit.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "msdFirst" | "unstable" | "twoPasses";
type P = { a: number[] };

function program(lang: Lang, p: P, m: Mut): string {
  const exps = m === "msdFirst" ? "100, 10, 1" : m === "twoPasses" ? "1, 10" : "1, 10, 100";
  if (lang === "python") {
    return [
      `a = [${p.a.join(", ")}]`,
      "out = []",
      `for e in (${exps}):`,
      "    buckets = [[] for _ in range(10)]",
      "    for x in a:",
      `        buckets[x // e % 10].${m === "unstable" ? "insert(0, x)" : "append(x)"}`,
      "    a = [x for b in buckets for x in b]",
      '    out.append(",".join(map(str, a)))',
      'print(" | ".join(out))',
    ].join("\n");
  }
  const java = lang === "java";
  const lines = java
    ? [
      `int[] a = {${p.a.join(", ")}};`,
      "StringBuilder out = new StringBuilder();",
      `for (int e : new int[] {${exps}}) {`,
      "    List<List<Integer>> b = new ArrayList<>();",
      "    for (int d = 0; d < 10; d++) b.add(new ArrayList<>());",
      `    for (int x : a) b.get(x / e % 10).${m === "unstable" ? "add(0, x)" : "add(x)"};`,
      "    int k = 0;",
      "    for (List<Integer> bucket : b) for (int x : bucket) a[k++] = x;",
      '    if (out.length() > 0) out.append(" | ");',
      '    for (int q = 0; q < a.length; q++) out.append(q > 0 ? "," : "").append(a[q]);',
      "}",
      "System.out.println(out);",
    ]
    : [
      `std::vector<int> a = {${p.a.join(", ")}};`,
      "std::string out;",
      `for (int e : {${exps}}) {`,
      "    std::vector<std::vector<int>> b(10);",
      `    for (int x : a) ${m === "unstable" ? "b[x / e % 10].insert(b[x / e % 10].begin(), x)" : "b[x / e % 10].push_back(x)"};`,
      "    a.clear();",
      "    for (auto &bucket : b) for (int x : bucket) a.push_back(x);",
      '    if (!out.empty()) out += " | ";',
      '    for (std::size_t q = 0; q < a.size(); q++) out += (q ? "," : "") + std::to_string(a[q]);',
      "}",
      "std::cout << out << std::endl;",
    ];
  return java ? javaProg(lines, "", "import java.util.ArrayList;\nimport java.util.List;") : cppProg(lines, "", "#include <iostream>\n#include <string>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-radix-passes",
  version: "1",
  nodeIds: ["algo.sort.non-comparison"],
  type: "trace",
  subconcepts: ["radix-lsd", "counting-sort-stable-backward"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 3329);
    const difficulty = difficultyOf(seed);
    const n = { easy: 4, medium: 5, hard: 6, exam_plus: 7 }[difficulty];
    const a = Array.from({ length: n }, () => r.int(100, 999));
    if (new Set(a.map((x) => x % 10)).size === n) a[1] = Math.floor(a[1] / 10) * 10 + (a[0] % 10); // a repeated ones digit makes stability visible
    const p: P = { a };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["1, 10, 100", "radix-lsd"], ["append(x)", "counting-sort-stable-backward"], ["add(x)", "counting-sort-stable-backward"], ["push_back(x)", "counting-sort-stable-backward"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `LSD radix sort of [${a.join(", ")}]: one pass per digit (ones, tens, hundreds), each pass dropping numbers into buckets 0–9 in order and collecting the buckets in order. The program prints the array after each pass, separated by " | ". What is printed?`,
      difficulty,
      watchedVars: ["a", "e", "buckets"],
      code,
      lineTags,
      mutations: [
        { tag: "radix-order-wrong", whyWrong: "This trace starts with the hundreds digit. LSD radix sort goes from the least significant digit up; only then does each later, stable pass keep the earlier digits' order.", code: mut("msdFirst") },
        { tag: "radix-stability-ignored", whyWrong: "This trace collects each bucket in reverse order, so equal digits lose the order of the previous pass. Each pass must be stable.", code: mut("unstable") },
        { tag: "non-comparison-bound-confused", whyWrong: "This trace stops after the tens digit. A d-digit key needs d passes; the hundreds digit decides the final order.", code: mut("twoPasses") },
      ],
      explain: (answer) => `Each pass orders by one digit, keeping the order of equal digits from the previous pass, so after the hundreds pass the array is sorted. Output: ${answer}`,
    };
  },
};
