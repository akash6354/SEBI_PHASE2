/**
 * Output questions on serving tasks from a min-priority queue keyed on (priority, arrival number): lower
 * priority number first, and among equal priorities the earlier arrival first. Python uses heapq on tuples,
 * Java a PriorityQueue with a comparator, C++ std::priority_queue with std::greater over pairs.
 * Wrong options are executed mutations: served in arrival order, highest priority number first, and equal
 * priorities broken by the LATER arrival.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "fifo" | "maxFirst" | "lateTie";
type P = { pr: number[]; names: string };

function program(lang: Lang, p: P, m: Mut): string {
  const sp = m === "maxFirst" ? "-pr[i]" : m === "fifo" ? "0" : "pr[i]";
  const sq = m === "lateTie" ? "-i" : "i";
  if (lang === "python") {
    return [
      "import heapq",
      "",
      `pr, names = [${p.pr.join(", ")}], "${p.names}"`,
      "h = []",
      "for i in range(len(pr)):",
      `    heapq.heappush(h, (${sp}, ${sq}, names[i]))`,
      'print("".join(heapq.heappop(h)[2] for _ in range(len(h))))',
    ].join("\n");
  }
  const java = lang === "java";
  const n = p.pr.length;
  if (java) {
    return javaProg([
      `int[] pr = {${p.pr.join(", ")}};`,
      `String names = "${p.names}";`,
      "PriorityQueue<int[]> h = new PriorityQueue<>((x, y) -> x[0] != y[0] ? Integer.compare(x[0], y[0]) : Integer.compare(x[1], y[1]));",
      `for (int i = 0; i < ${n}; i++) h.add(new int[] {${sp}, ${sq}, i});`,
      "StringBuilder s = new StringBuilder();",
      "while (!h.isEmpty()) s.append(names.charAt(h.poll()[2]));",
      "System.out.println(s);",
    ], "", "import java.util.PriorityQueue;");
  }
  return cppProg([
    `std::vector<int> pr = {${p.pr.join(", ")}};`,
    `std::string names = "${p.names}";`,
    "std::priority_queue<std::tuple<int, int, int>, std::vector<std::tuple<int, int, int>>, std::greater<>> h;",
    `for (int i = 0; i < ${n}; i++) h.emplace(${sp}, ${sq}, i);`,
    "std::string s;",
    "while (!h.empty()) { s += names[std::get<2>(h.top())]; h.pop(); }",
    "std::cout << s << std::endl;",
  ], "", "#include <functional>\n#include <iostream>\n#include <queue>\n#include <string>\n#include <tuple>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-pq-task-order",
  version: "1",
  nodeIds: ["ds.queue.priority"],
  type: "output",
  subconcepts: ["pq-ordering", "pq-lang-apis", "pq-min-vs-max-default"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 5639);
    const difficulty = difficultyOf(seed);
    const n = { easy: 4, medium: 5, hard: 6, exam_plus: 7 }[difficulty];
    const pr = Array.from({ length: n }, () => r.int(1, 3));
    if (new Set(pr).size === n || new Set(pr).size === 1) return null; // ties and differences both needed
    const names = "ABCDEFG".slice(0, n);
    const p: P = { pr, names };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["heappush", "pq-lang-apis"], ["new PriorityQueue", "pq-lang-apis"], ["std::greater", "pq-min-vs-max-default"], ["(pr[i], i", "pq-ordering"], ["{pr[i], i", "pq-ordering"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Tasks ${[...names].map((c, i) => `${c}(priority ${pr[i]})`).join(", ")} arrive in that order and go into a min-priority queue keyed on (priority, arrival number): a lower number is served first, and equal priorities in arrival order. In which order are the tasks served?`,
      difficulty,
      watchedVars: ["h"],
      code,
      lineTags,
      mutations: [
        { tag: "pq-fifo-assumed", whyWrong: "This order is just the arrival order. A priority queue serves by priority; arrival only breaks ties.", code: mut("fifo") },
        { tag: "pq-max-default-assumed", whyWrong: "This order serves the HIGHEST priority number first. The key here is a min-ordering: priority 1 comes before 2 and 3.", code: mut("maxFirst") },
        { tag: "pq-tie-order", whyWrong: "This order breaks ties by the later arrival. The key's second part is the arrival number, so equal priorities come out first-come first-served.", code: mut("lateTie") },
      ],
      explain: (answer) => `Sorting by (priority, arrival): ${[...names].map((c, i) => ({ c, k: pr[i] * 100 + i })).sort((x, y) => x.k - y.k).map((x) => x.c).join("")}. Output: ${answer}`,
    };
  },
};
