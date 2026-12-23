/**
 * Output questions on keeping the k SMALLEST values of a stream in a MAX-heap of size k: push each value, pop the
 * largest when the heap grows beyond k; at the end the top is the k-th smallest and the heap holds the k smallest.
 * Python negates values to use heapq as a max-heap; Java uses PriorityQueue with Comparator.reverseOrder(); C++
 * std::priority_queue is a max-heap already. Wrong options are executed mutations: a min-heap (keeps the k
 * largest), popping before pushing (the new value never competes), and size k − 1.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "minHeap" | "popFirst" | "kMinusOne";
type P = { xs: number[]; k: number };

function program(lang: Lang, p: P, m: Mut): string {
  const K = m === "kMinusOne" ? "k - 1" : "k";
  if (lang === "python") {
    const sign = m === "minHeap" ? "" : "-";
    const body = m === "popFirst"
      ? ["    if len(h) == k:", "        heapq.heappop(h)", `    heapq.heappush(h, ${sign}x)`]
      : [`    heapq.heappush(h, ${sign}x)`, `    if len(h) > ${K}:`, "        heapq.heappop(h)"];
    return ["import heapq", "", `xs, k = [${p.xs.join(", ")}], ${p.k}`, "h = []", "for x in xs:", ...body, `kept = sorted(${sign}v for v in h)`, `print("kth=" + str(${sign}h[0]), "kept=" + ",".join(map(str, kept)))`].join("\n");
  }
  const java = lang === "java";
  const body = m === "popFirst"
    ? `if (h.size() == k) h.${java ? "poll" : "pop"}(); h.${java ? "add" : "push"}(x);`
    : `h.${java ? "add" : "push"}(x); if (h.size() > ${K}) h.${java ? "poll" : "pop"}();`;
  const lines = java
    ? [
      `int[] xs = {${p.xs.join(", ")}};`,
      `int k = ${p.k};`,
      `PriorityQueue<Integer> h = new PriorityQueue<>(${m === "minHeap" ? "" : "Comparator.reverseOrder()"});`,
      `for (int x : xs) { ${body} }`,
      "int top = h.peek();",
      "List<Integer> kept = new ArrayList<>(h);",
      "Collections.sort(kept);",
      "StringBuilder s = new StringBuilder();",
      'for (int q = 0; q < kept.size(); q++) s.append(q > 0 ? "," : "").append(kept.get(q));',
      'System.out.println("kth=" + top + " kept=" + s);',
    ]
    : [
      `std::vector<int> xs = {${p.xs.join(", ")}};`,
      `std::size_t k = ${p.k};`,
      `std::priority_queue<int, std::vector<int>, ${m === "minHeap" ? "std::greater<int>" : "std::less<int>"}> h;`,
      `for (int x : xs) { ${body} }`,
      "int top = h.top();",
      "std::vector<int> kept;",
      "while (!h.empty()) { kept.push_back(h.top()); h.pop(); }",
      "std::sort(kept.begin(), kept.end());",
      "std::string s;",
      'for (std::size_t q = 0; q < kept.size(); q++) s += (q ? "," : "") + std::to_string(kept[q]);',
      'std::cout << "kth=" << top << " kept=" << s << std::endl;',
    ];
  return java
    ? javaProg(lines, "", "import java.util.ArrayList;\nimport java.util.Collections;\nimport java.util.Comparator;\nimport java.util.List;\nimport java.util.PriorityQueue;")
    : cppProg(lines, "", "#include <algorithm>\n#include <functional>\n#include <iostream>\n#include <queue>\n#include <string>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-k-smallest-maxheap",
  version: "1",
  nodeIds: ["ds.heap.pq-kth"],
  type: "output",
  subconcepts: ["top-k", "heap-lang-apis", "kth-largest-min-heap"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 5099);
    const difficulty = difficultyOf(seed);
    const n = { easy: 6, medium: 7, hard: 8, exam_plus: 9 }[difficulty];
    const xs = r.shuffle(Array.from({ length: 50 }, (_, x) => x + 1)).slice(0, n);
    const k = r.int(3, Math.min(4, n - 2));
    const p: P = { xs, k };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["-x", "heap-lang-apis"], ["Comparator.reverseOrder()", "heap-lang-apis"], ["std::less<int>", "heap-lang-apis"], ["> k", "top-k"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Stream [${xs.join(", ")}], k = ${k}. To keep the ${k} smallest values, each value is pushed onto a MAX-heap and the largest is popped whenever the heap holds more than ${k}. The program prints the heap's top (the k-th smallest) and the kept values in ascending order. What is printed?`,
      difficulty,
      watchedVars: ["h", "x"],
      code,
      lineTags,
      mutations: [
        { tag: "kth-heap-type-wrong", whyWrong: "This output uses a MIN-heap, which throws away the smallest values and keeps the k largest. To keep the k smallest, the heap must evict its largest element.", code: mut("minHeap") },
        { tag: "heap-push-pop-order", whyWrong: "This output pops BEFORE pushing, so a new small value can be pushed after a smaller one was thrown out. Push first, then remove the largest of the k + 1.", code: mut("popFirst") },
        { tag: "off-by-one-bound", whyWrong: `This output keeps only k − 1 values, so its top is the (k−1)-th smallest. Pop when the heap holds more than ${k}.`, code: mut("kMinusOne") },
      ],
      explain: (answer) => `The max-heap always holds the ${k} smallest values seen so far; its top is the largest of them, the k-th smallest overall. Output: ${answer}`,
    };
  },
};
