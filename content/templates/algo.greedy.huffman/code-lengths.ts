/**
 * Output questions on Huffman code lengths. Each heap entry is (weight, tie, list of symbols); merging the two
 * smallest adds one bit to every symbol in both lists. Ties are broken by a creation counter so every language
 * merges in the same order. The program prints each symbol's code length (in input order) and the total bits
 * Σ freq × length. Wrong options are executed mutations: merging the two LARGEST weights, adding a bit only to
 * the symbols of the first group, and lengths given as each symbol's rank by frequency.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "largest" | "firstOnly" | "rank";
type P = { syms: string; fr: number[] };

function program(lang: Lang, p: P, m: Mut): string {
  const k = p.fr.length;
  if (lang === "python") {
    if (m === "rank") {
      return [`syms, fr = "${p.syms}", [${p.fr.join(", ")}]`, "order = sorted(range(len(fr)), key=lambda i: (-fr[i], i))", "ln = [0] * len(fr)", "for r, i in enumerate(order):", "    ln[i] = min(r + 1, len(fr) - 1)", 'print(" ".join(f"{syms[i]}{ln[i]}" for i in range(len(fr))), sum(f * l for f, l in zip(fr, ln)))'].join("\n");
    }
    const pop = m === "largest" ? "h.pop(h.index(max(h)))" : "heapq.heappop(h)";
    return [
      "import heapq",
      "",
      `syms, fr = "${p.syms}", [${p.fr.join(", ")}]`,
      "ln = [0] * len(fr)",
      "h = [(f, i, [i]) for i, f in enumerate(fr)]",
      "heapq.heapify(h)",
      "tie = len(fr)",
      "while len(h) > 1:",
      `    a = ${pop}`,
      `    b = ${pop}`,
      `    for s in a[2]${m === "firstOnly" ? "" : " + b[2]"}:`,
      "        ln[s] += 1",
      `    ${m === "largest" ? "h.append(" : "heapq.heappush(h, "}(a[0] + b[0], tie, a[2] + b[2]))`,
      "    tie += 1",
      'print(" ".join(f"{syms[i]}{ln[i]}" for i in range(len(fr))), sum(f * l for f, l in zip(fr, ln)))',
    ].join("\n");
  }
  const java = lang === "java";
  if (m === "rank") {
    const lines = [
      java ? `String syms = "${p.syms}";` : `std::string syms = "${p.syms}";`,
      java ? `int[] fr = {${p.fr.join(", ")}};` : `std::vector<int> fr = {${p.fr.join(", ")}};`,
      `int k = ${k}, total = 0;`,
      java ? "int[] ln = new int[k];" : "std::vector<int> ln(k, 0);",
      "for (int i = 0; i < k; i++) { int r = 0; for (int j = 0; j < k; j++) if (fr[j] > fr[i] || (fr[j] == fr[i] && j < i)) r++; ln[i] = r + 1 < k - 1 ? r + 1 : k - 1; total += fr[i] * ln[i]; }",
      java ? "StringBuilder s = new StringBuilder();" : "std::string s;",
      `for (int i = 0; i < k; i++) ${java ? 's.append(syms.charAt(i)).append(ln[i]).append(" ");' : 's += std::string(1, syms[i]) + std::to_string(ln[i]) + " ";'}`,
      java ? "System.out.println(s.toString() + total);" : "std::cout << s << total << std::endl;",
    ];
    return java ? javaProg(lines) : cppProg(lines, "", "#include <iostream>\n#include <string>\n#include <vector>");
  }
  // entries: weight, tie, then a bitmask of the symbols in the group (k <= 8)
  const pickCmp = m === "largest" ? "worse" : "better";
  const helper = java
    ? `    static boolean better(long[] x, long[] y) { return x[0] != y[0] ? x[0] < y[0] : x[1] < y[1]; }\n    static boolean worse(long[] x, long[] y) { return x[0] != y[0] ? x[0] > y[0] : x[1] > y[1]; }`
    : "bool better(const std::vector<long> &x, const std::vector<long> &y) { return x[0] != y[0] ? x[0] < y[0] : x[1] < y[1]; }\nbool worse(const std::vector<long> &x, const std::vector<long> &y) { return x[0] != y[0] ? x[0] > y[0] : x[1] > y[1]; }";
  const T = java ? "long[]" : "std::vector<long>";
  const lines = [
    java ? `String syms = "${p.syms}";` : `std::string syms = "${p.syms}";`,
    java ? `int[] fr = {${p.fr.join(", ")}};` : `std::vector<int> fr = {${p.fr.join(", ")}};`,
    `int k = ${k}, tie = k;`,
    java ? "int[] ln = new int[k];" : "std::vector<int> ln(k, 0);",
    java ? "List<long[]> h = new ArrayList<>();" : "std::vector<std::vector<long>> h;",
    `for (int i = 0; i < k; i++) h.${java ? "add(new long[] {fr[i], i, 1L << i})" : "push_back({fr[i], i, 1L << i})"};`,
    "while (h.size() > 1) {",
    `    ${T} got[2];`.replace(`${T} got[2];`, java ? "long[][] got = new long[2][];" : "std::vector<long> got[2];"),
    "    for (int t = 0; t < 2; t++) {",
    `        int bi = 0; for (int q = 1; q < (int) h.size(); q++) if (${pickCmp}(h.${java ? "get(q)" : "at(q)"}, h.${java ? "get(bi)" : "at(bi)"})) bi = q;`,
    `        got[t] = h.${java ? "get(bi)" : "at(bi)"}; h.${java ? "remove(bi)" : "erase(h.begin() + bi)"};`,
    "    }",
    `    for (int s = 0; s < k; s++) if (((got[0][2] >> s) & 1) != 0${m === "firstOnly" ? "" : " || ((got[1][2] >> s) & 1) != 0"}) ln[s]++;`,
    `    h.${java ? "add(new long[] {got[0][0] + got[1][0], tie++, got[0][2] | got[1][2]})" : "push_back({got[0][0] + got[1][0], tie++, got[0][2] | got[1][2]})"};`,
    "}",
    "long total = 0;",
    "for (int i = 0; i < k; i++) total += (long) fr[i] * ln[i];",
    java ? "StringBuilder s = new StringBuilder();" : "std::string s;",
    `for (int i = 0; i < k; i++) ${java ? 's.append(syms.charAt(i)).append(ln[i]).append(" ");' : 's += std::string(1, syms[i]) + std::to_string(ln[i]) + " ";'}`,
    java ? "System.out.println(s.toString() + total);" : "std::cout << s << total << std::endl;",
  ];
  return java ? javaProg(lines, helper, "import java.util.ArrayList;\nimport java.util.List;") : cppProg(lines, helper, "#include <iostream>\n#include <string>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-huffman-lengths",
  version: "1",
  nodeIds: ["algo.greedy.huffman"],
  type: "output",
  subconcepts: ["huffman-code-lengths", "huffman-merge-two-smallest", "huffman-total-bits"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 1949);
    const difficulty = difficultyOf(seed);
    const k = { easy: 4, medium: 5, hard: 5, exam_plus: 6 }[difficulty];
    const fr = r.shuffle(Array.from({ length: 30 }, (_, x) => x + 1)).slice(0, k); // distinct frequencies
    const p: P = { syms: "ABCDEF".slice(0, k), fr };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["heappop", "huffman-merge-two-smallest"], ["better(", "huffman-merge-two-smallest"], ["ln[s] += 1", "huffman-code-lengths"], ["ln[s]++", "huffman-code-lengths"], ["total", "huffman-total-bits"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Huffman coding of symbols ${[...p.syms].map((c, i) => `${c}:${fr[i]}`).join(", ")}. Repeatedly merge the two lightest groups (ties: older group first); each merge adds one bit to the code of every symbol in the two groups. The program prints each symbol with its code length and the total encoded bits. What is printed?`,
      difficulty,
      watchedVars: ["h", "ln"],
      code,
      lineTags,
      mutations: [
        { tag: "huffman-merge-wrong", whyWrong: "This output merges the two HEAVIEST groups. Huffman always merges the two lightest, which pushes rare symbols deeper and gives frequent ones short codes.", code: mut("largest") },
        { tag: "huffman-length-wrong", whyWrong: "This output adds a bit only to the first group of each merge. Both merged groups move one level deeper, so every symbol in either group gains a bit.", code: mut("firstOnly") },
        { tag: "huffman-prefix-confused", whyWrong: "This output assigns lengths 1, 2, 3, … by frequency rank. Code lengths come from the merge tree; several symbols can share a length.", code: mut("rank") },
      ],
      explain: (answer) => `Each symbol's code length is the number of merges its group took part in (its depth in the Huffman tree). Output: ${answer}`,
    };
  },
};
