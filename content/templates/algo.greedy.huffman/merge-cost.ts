/**
 * Output questions on Huffman coding cost: repeatedly remove the two smallest weights from a min-heap and push
 * their sum; every merged sum is added to the total, which equals the encoded length in bits (sum of
 * frequency × code length). The program prints the merged sums in order and the total.
 * Wrong options are executed mutations: merging in a fixed sorted order (running sum + next, no heap), counting
 * the leaves' weights again on top of the merges, and a fixed-length code (ceil(log2 k) bits per symbol).
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "chain" | "leaves" | "fixed";
type P = { fr: number[] };

function program(lang: Lang, p: P, m: Mut): string {
  if (lang === "python") {
    const merge = m === "chain"
      ? ["xs = sorted(fr)", "cur = xs[0]", "for x in xs[1:]:", "    cur += x", "    merges.append(cur)"]
      : ["heap = list(fr)", "heapq.heapify(heap)", "while len(heap) > 1:", "    a = heapq.heappop(heap)", "    b = heapq.heappop(heap)", "    merges.append(a + b)", "    heapq.heappush(heap, a + b)"];
    const total = m === "leaves" ? "sum(merges) + sum(fr)" : m === "fixed" ? "sum(fr) * (len(fr) - 1).bit_length()" : "sum(merges)";
    return ["import heapq", "", `fr = [${p.fr.join(", ")}]`, "merges = []", ...merge, `total = ${total}`, 'print(",".join(map(str, merges)), total)'].join("\n");
  }
  const java = lang === "java";
  const merge = m === "chain"
    ? [java ? "int[] xs = fr.clone(); Arrays.sort(xs);" : "std::vector<int> xs = fr; std::sort(xs.begin(), xs.end());", "int cur = xs[0];", `for (int i = 1; i < ${java ? "xs.length" : "(int) xs.size()"}; i++) { cur += xs[i]; merges.${java ? "add" : "push_back"}(cur); }`]
    : java
      ? ["PriorityQueue<Integer> heap = new PriorityQueue<>();", "for (int x : fr) heap.add(x);", "while (heap.size() > 1) { int a = heap.poll(), b = heap.poll(); merges.add(a + b); heap.add(a + b); }"]
      : ["std::priority_queue<int, std::vector<int>, std::greater<int>> heap(fr.begin(), fr.end());", "while (heap.size() > 1) { int a = heap.top(); heap.pop(); int b = heap.top(); heap.pop(); merges.push_back(a + b); heap.push(a + b); }"];
  const bits = "int bits = 0; while ((1 << bits) < n) bits++;";
  const tot = m === "leaves" ? "total += sumFr;" : m === "fixed" ? `${bits} total = sumFr * bits;` : "";
  const lines = [
    java ? `int[] fr = {${p.fr.join(", ")}};` : `std::vector<int> fr = {${p.fr.join(", ")}};`,
    ...(m === "leaves" || m === "fixed" ? [`int n = ${p.fr.length}, sumFr = 0;`, "for (int x : fr) sumFr += x;"] : []),
    java ? "List<Integer> merges = new ArrayList<>();" : "std::vector<int> merges;",
    ...merge,
    "int total = 0;",
    "for (int x : merges) total += x;",
    ...(tot ? [tot] : []),
    java ? "StringBuilder s = new StringBuilder();" : "std::string s;",
    `for (int x : merges) ${java ? 's.append(s.length() > 0 ? "," : "").append(x);' : 's += (s.empty() ? "" : ",") + std::to_string(x);'}`,
    java ? 'System.out.println(s + " " + total);' : 'std::cout << s << " " << total << std::endl;',
  ];
  return java
    ? javaProg(lines, "", "import java.util.ArrayList;\nimport java.util.Arrays;\nimport java.util.List;\nimport java.util.PriorityQueue;")
    : cppProg(lines, "", "#include <algorithm>\n#include <functional>\n#include <iostream>\n#include <queue>\n#include <string>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-huffman-cost",
  version: "1",
  nodeIds: ["algo.greedy.huffman"],
  type: "output",
  subconcepts: ["huffman-merge-two-smallest", "huffman-total-bits", "huffman-code-lengths"],
  languages: LANGS3,
  seeds: 90, // about half the seeds give three distinct wrong totals
  generate(seed) {
    const r = prng(seed + 4789);
    const difficulty = difficultyOf(seed);
    const k = { easy: 4, medium: 5, hard: 5, exam_plus: 6 }[difficulty];
    const fr = Array.from({ length: k }, () => r.int(1, 20));
    const p: P = { fr };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["heappop", "huffman-merge-two-smallest"], ["poll()", "huffman-merge-two-smallest"], ["heap.top()", "huffman-merge-two-smallest"], ["sum(merges)", "huffman-total-bits"], ["total += x", "huffman-total-bits"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Symbol frequencies ${fr.join(", ")}. Huffman's algorithm repeatedly merges the two smallest weights in a min-heap; the program prints each merged sum in order and their total, which is the encoded length in bits. What is printed?`,
      difficulty,
      watchedVars: ["heap", "merges"],
      code,
      lineTags,
      mutations: [
        { tag: "huffman-merge-wrong", whyWrong: "This output adds the weights one by one in sorted order. After each merge the new weight goes back into the heap, and the next merge again takes the two smallest, which need not include it.", code: mut("chain") },
        { tag: "huffman-total-wrong", whyWrong: "This total adds the leaf frequencies on top of the merged sums. The merged sums alone already count each symbol once per bit of its code.", code: mut("leaves") },
        { tag: "huffman-length-wrong", whyWrong: `This total uses a fixed-length code of ceil(log2 ${k}) bits per symbol. Huffman gives frequent symbols shorter codes.`, code: mut("fixed") },
      ],
      explain: (answer) => `Each merge of the two smallest weights adds one bit to every symbol beneath it, so the sum of all merged weights is the total encoded length. Output: ${answer}`,
    };
  },
};
