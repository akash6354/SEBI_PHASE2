/**
 * Output questions on the k-th largest of a stream using a MIN-heap of size k (push, pop when size > k; the top is
 * the answer), plus what each library's default priority queue gives at the top for the same numbers:
 * Python heapq and Java PriorityQueue are min-heaps, C++ std::priority_queue is a max-heap.
 * Wrong options are executed mutations: a max-heap of size k (gives the k-th smallest), a heap of size k + 1,
 * and the library default read the other way round.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "maxHeap" | "kPlusOne" | "defaultFlip";
type P = { xs: number[]; k: number };

function program(lang: Lang, p: P, m: Mut): string {
  const K = m === "kPlusOne" ? "k + 1" : "k";
  if (lang === "python") {
    const push = m === "maxHeap" ? "heapq.heappush(h, -x)" : "heapq.heappush(h, x)";
    const top = m === "maxHeap" ? "-h[0]" : "h[0]";
    return [
      "import heapq",
      "",
      `xs, k = [${p.xs.join(", ")}], ${p.k}`,
      "h = []",
      "for x in xs:",
      `    ${push}`,
      `    if len(h) > ${K}:`,
      "        heapq.heappop(h)",
      "d = list(xs)",
      "heapq.heapify(d)",
      `print("kth=" + str(${top}), "top=" + str(${m === "defaultFlip" ? "max(xs)" : "d[0]"}))`,
    ].join("\n");
  }
  const java = lang === "java";
  if (java) {
    return javaProg([
      `int[] xs = {${p.xs.join(", ")}};`,
      `int k = ${p.k};`,
      `PriorityQueue<Integer> h = new PriorityQueue<>(${m === "maxHeap" ? "Comparator.reverseOrder()" : ""});`,
      `for (int x : xs) { h.add(x); if (h.size() > ${K}) h.poll(); }`,
      "PriorityQueue<Integer> d = new PriorityQueue<>();",
      "for (int x : xs) d.add(x);",
      `System.out.println("kth=" + h.peek() + " top=" + ${m === "defaultFlip" ? "Collections.max(d)" : "d.peek()"});`,
    ], "", "import java.util.Collections;\nimport java.util.Comparator;\nimport java.util.PriorityQueue;");
  }
  return cppProg([
    `std::vector<int> xs = {${p.xs.join(", ")}};`,
    `std::size_t k = ${p.k};`,
    `std::priority_queue<int, std::vector<int>, ${m === "maxHeap" ? "std::less<int>" : "std::greater<int>"}> h;`,
    `for (int x : xs) { h.push(x); if (h.size() > ${K}) h.pop(); }`,
    "std::priority_queue<int> d(xs.begin(), xs.end());",
    `std::cout << "kth=" << h.top() << " top=" << ${m === "defaultFlip" ? "*std::min_element(xs.begin(), xs.end())" : "d.top()"} << std::endl;`,
  ], "", "#include <algorithm>\n#include <functional>\n#include <iostream>\n#include <queue>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-kth-largest-heap",
  version: "1",
  nodeIds: ["ds.heap.pq-kth"],
  type: "output",
  subconcepts: ["kth-largest-min-heap", "heap-lang-apis", "top-k"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 3793);
    const difficulty = difficultyOf(seed);
    const n = { easy: 6, medium: 7, hard: 8, exam_plus: 9 }[difficulty];
    const xs = r.shuffle(Array.from({ length: 60 }, (_, x) => x + 1)).slice(0, n);
    const k = r.int(2, Math.min(4, n - 2));
    const p: P = { xs, k };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["heappush(h, x)", "kth-largest-min-heap"], ["std::greater<int>", "kth-largest-min-heap"], ["new PriorityQueue<>()", "heap-lang-apis"], ["heapify", "heap-lang-apis"], ["std::priority_queue<int> d", "heap-lang-apis"], ["> k", "top-k"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Stream [${xs.join(", ")}], k = ${k}. A min-heap keeps the ${k} largest values seen (pop when it holds more than ${k}); its top is the k-th largest. The program also builds the language's default priority queue from all the numbers and prints its top. What is printed?`,
      difficulty,
      watchedVars: ["h", "x"],
      code,
      lineTags,
      mutations: [
        { tag: "kth-heap-type-wrong", whyWrong: "This output keeps a MAX-heap of size k, which throws away the large values and ends with the k-th smallest. The k largest are kept in a min-heap so the smallest of them is on top.", code: mut("maxHeap") },
        { tag: "off-by-one-bound", whyWrong: `This output lets the heap hold k + 1 values, so its top is the (k+1)-th largest. Pop as soon as the size exceeds ${k}.`, code: mut("kPlusOne") },
        { tag: "heap-default-order", whyWrong: "This output reads the default priority queue the wrong way round. Python heapq and Java PriorityQueue are min-heaps (top = smallest); C++ std::priority_queue is a max-heap (top = largest).", code: mut("defaultFlip") },
      ],
      explain: (answer, lang) => `The size-${k} min-heap ends holding the ${k} largest values, smallest of them on top. ${lang === "cpp" ? "std::priority_queue is a max-heap, so its top is the largest." : "The default heap is a min-heap, so its top is the smallest."} Output: ${answer}`,
    };
  },
};
