/**
 * Output questions on building a max-heap bottom-up: sift down every internal node from n/2 - 1 down to 0,
 * swapping with the LARGER child until the node is no smaller than its children. The program prints the array
 * and the number of swaps. Wrong options are executed mutations: internal nodes processed from the root
 * downwards, starting one internal node too late (n/2 - 2), and a sift that stops after one swap; plus the
 * modelled belief that the result is fully sorted.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg, literal } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "topDown" | "lateStart" | "oneSwap";
type P = { a: number[] };

function program(lang: Lang, p: P, m: Mut): string {
  const start = m === "lateStart" ? "n / 2 - 2" : "n / 2 - 1";
  if (lang === "python") {
    const order = m === "topDown" ? "range(0, n // 2)" : `range(${start.replace("/", "//")}, -1, -1)`;
    return [
      `a = [${p.a.join(", ")}]`,
      "n, swaps = len(a), 0",
      "def sift(i):",
      "    global swaps",
      "    while True:",
      "        big, l, r = i, 2 * i + 1, 2 * i + 2",
      "        if l < n and a[l] > a[big]:",
      "            big = l",
      "        if r < n and a[r] > a[big]:",
      "            big = r",
      "        if big == i:",
      "            return",
      "        a[i], a[big] = a[big], a[i]",
      "        swaps += 1",
      `        ${m === "oneSwap" ? "return" : "i = big"}`,
      `for i in ${order}:`,
      "    sift(i)",
      'print(" ".join(map(str, a)), "swaps=" + str(swaps))',
    ].join("\n");
  }
  const java = lang === "java";
  const order = m === "topDown" ? "for (int i = 0; i < n / 2; i++)" : `for (int i = ${start}; i >= 0; i--)`;
  const fn = [
    `${java ? "    static " : ""}int swaps = 0;`,
    `${java ? "    static " : ""}void sift(${java ? "int[] a" : "std::vector<int> &a"}, int n, int i) {`,
    `${java ? "    " : ""}    while (true) {`,
    `${java ? "    " : ""}        int big = i, l = 2 * i + 1, r = 2 * i + 2;`,
    `${java ? "    " : ""}        if (l < n && a[l] > a[big]) big = l;`,
    `${java ? "    " : ""}        if (r < n && a[r] > a[big]) big = r;`,
    `${java ? "    " : ""}        if (big == i) return;`,
    `${java ? "    " : ""}        int t = a[i]; a[i] = a[big]; a[big] = t;`,
    `${java ? "    " : ""}        swaps++;`,
    `${java ? "    " : ""}        ${m === "oneSwap" ? "return;" : "i = big;"}`,
    `${java ? "    " : ""}    }`,
    `${java ? "    " : ""}}`,
  ].join("\n");
  const lines = [
    java ? `int[] a = {${p.a.join(", ")}};` : `std::vector<int> a = {${p.a.join(", ")}};`,
    `int n = ${p.a.length};`,
    `${order} sift(a, n, i);`,
    java ? "StringBuilder s = new StringBuilder();" : "std::string s;",
    `for (int x : a) ${java ? 's.append(x).append(" ");' : 's += std::to_string(x) + " ";'}`,
    java ? 'System.out.println(s + "swaps=" + swaps);' : 'std::cout << s << "swaps=" << swaps << std::endl;',
  ];
  return java ? javaProg(lines, fn) : cppProg(lines, fn, "#include <iostream>\n#include <string>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-build-heap",
  version: "1",
  nodeIds: ["ds.heap.build"],
  type: "output",
  subconcepts: ["build-heap-bottom-up", "build-heap-start-index"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 6173);
    const difficulty = difficultyOf(seed);
    const n = { easy: 6, medium: 7, hard: 8, exam_plus: 9 }[difficulty];
    const a = r.shuffle(Array.from({ length: 30 }, (_, k) => k + 1)).slice(0, n);
    const p: P = { a };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["n // 2 - 1", "build-heap-start-index"], ["n / 2 - 1", "build-heap-start-index"], ["sift(i)", "build-heap-bottom-up"], ["sift(a, n, i)", "build-heap-bottom-up"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    const sorted = [...a].sort((x, y) => y - x).join(" ");
    // the true number of swaps, so the "sorted" option differs only in the array
    const h = [...a];
    let swaps = 0;
    for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
      for (let j = i; ;) {
        let big = j;
        for (const c of [2 * j + 1, 2 * j + 2]) if (c < n && h[c] > h[big]) big = c;
        if (big === j) break;
        [h[j], h[big]] = [h[big], h[j]];
        swaps++;
        j = big;
      }
    }
    return {
      params: p,
      stem: `Build a max-heap from [${a.join(", ")}] bottom-up: sift down each internal node from index n/2 - 1 down to 0, swapping with the larger child while it is smaller. The program prints the array and the number of swaps. What is printed?`,
      difficulty,
      watchedVars: ["a", "i", "big", "swaps"],
      code,
      lineTags,
      mutations: [
        { tag: "build-order-wrong", whyWrong: "This output sifts internal nodes from the root downwards. A node can only be sifted once both its subtrees are heaps, so build-heap goes from n/2 - 1 DOWN to 0.", code: mut("topDown") },
        { tag: "build-start-index-wrong", whyWrong: "This output starts at n/2 - 2 and skips the last internal node. Index n/2 - 1 is the last node with a child.", code: mut("lateStart") },
        { tag: "heap-sift-wrong", whyWrong: "This output stops sifting after one swap. A node keeps moving down until it is no smaller than its children.", code: mut("oneSwap") },
        { tag: "heap-is-sorted-assumed", whyWrong: "This output is the array sorted in descending order. A heap only guarantees parent >= child, not a sorted array.", code: Object.fromEntries(LANGS3.map((l) => [l, literal(l, `${sorted} swaps=${swaps}`)])) },
      ],
      explain: (answer) => `Internal nodes are ${Math.floor(n / 2) - 1} down to 0; each is sifted down past its larger child until both children are smaller. Output: ${answer}`,
    };
  },
};
