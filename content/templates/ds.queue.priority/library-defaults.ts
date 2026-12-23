/**
 * Output questions on what each language's standard priority queue pops first. Python heapq and Java
 * PriorityQueue are MIN-heaps; C++ std::priority_queue is a MAX-heap. The same values are pushed and three are
 * popped; then the size and the next top are printed. Wrong options print what each misreading predicts: every
 * library a max-heap, every library a min-heap (one of these two is the right answer in each language), the queue
 * serving in arrival order, and the queue serving the newest value first.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg, literal } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type P = { xs: number[] };

function program(lang: Lang, p: P): string {
  if (lang === "python") return ["import heapq", "", "h = []", `for x in [${p.xs.join(", ")}]:`, "    heapq.heappush(h, x)", "popped = [heapq.heappop(h) for _ in range(3)]", 'print(",".join(map(str, popped)), len(h), h[0])'].join("\n");
  if (lang === "java") return javaProg(["PriorityQueue<Integer> h = new PriorityQueue<>();", `for (int x : new int[] {${p.xs.join(", ")}}) h.add(x);`, 'String popped = h.poll() + "," + h.poll() + "," + h.poll();', 'System.out.println(popped + " " + h.size() + " " + h.peek());'], "", "import java.util.PriorityQueue;");
  return cppProg(["std::priority_queue<int> h;", `for (int x : {${p.xs.join(", ")}}) h.push(x);`, "std::string popped;", 'for (int i = 0; i < 3; i++) { popped += (i ? "," : "") + std::to_string(h.top()); h.pop(); }', 'std::cout << popped << " " << h.size() << " " << h.top() << std::endl;'], "", "#include <iostream>\n#include <queue>\n#include <string>");
}

export const template: Template = {
  id: "tpl-pq-library-defaults",
  version: "2",
  nodeIds: ["ds.queue.priority"],
  type: "output",
  subconcepts: ["pq-min-vs-max-default", "pq-lang-apis"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 7559);
    const difficulty = difficultyOf(seed);
    const xs = r.shuffle(Array.from({ length: 40 }, (_, x) => x + 1)).slice(0, { easy: 5, medium: 6, hard: 7, exam_plus: 8 }[difficulty]);
    const p: P = { xs };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p);
      lineTags[l] = tagLines(code[l]!, [["heappush", "pq-lang-apis"], ["new PriorityQueue<>()", "pq-min-vs-max-default"], ["std::priority_queue<int>", "pq-min-vs-max-default"]]);
    }
    const asc = [...xs].sort((a, b) => a - b), desc = [...asc].reverse();
    const line = (order: number[]) => `${order.slice(0, 3).join(",")} ${xs.length - 3} ${order[3]}`;
    const lit = (f: (l: Lang) => string) => Object.fromEntries(LANGS3.map((l) => [l, literal(l, f(l))]));
    return {
      params: p,
      stem: `The values ${xs.join(", ")} are pushed into the language's standard priority queue (Python heapq, Java PriorityQueue, C++ std::priority_queue), three are popped, and then the size and the next top are printed. What is printed?`,
      difficulty,
      watchedVars: ["h"],
      code,
      lineTags,
      mutations: [
        { tag: "pq-max-default-assumed", whyWrong: "This output pops the largest values first in every language. Python heapq and Java PriorityQueue are min-heaps; only C++ std::priority_queue is a max-heap by default.", code: lit(() => line(desc)) },
        { tag: "heap-default-order", whyWrong: "This output pops the smallest values first in every language. C++ std::priority_queue is a max-heap unless you pass std::greater.", code: lit(() => line(asc)) },
        { tag: "pq-fifo-assumed", whyWrong: "This output serves the values in the order they were pushed. A priority queue serves by priority, not arrival.", code: lit(() => line(xs)) },
        { tag: "queue-lifo-confused", whyWrong: "This output serves the most recently pushed value first, like a stack. A priority queue ignores the order of arrival.", code: lit(() => line([...xs].reverse())) },
      ],
      explain: (answer, lang) => `${lang === "cpp" ? "std::priority_queue is a max-heap, so the largest come out first." : "This queue is a min-heap, so the smallest come out first."} Output: ${answer}`,
    };
  },
};
