/**
 * Output questions on the sliding-window maximum with a deque of indices: drop the front index once it leaves
 * the window, pop smaller values off the BACK before pushing i, and report a[front] for every full window.
 * Wrong options are executed mutations: the out-of-window index never dropped, the maximum read from the back
 * of the deque instead of the front, and reporting from i >= k instead of i >= k - 1 (the first window skipped).
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "noEvict" | "backMax" | "lateStart";
type P = { a: number[]; k: number };

function program(lang: Lang, p: P, m: Mut): string {
  const from = m === "lateStart" ? "k" : "k - 1";
  if (lang === "python") {
    return [
      "from collections import deque",
      "",
      `a, k = [${p.a.join(", ")}], ${p.k}`,
      "dq, out = deque(), []",
      "for i, x in enumerate(a):",
      ...(m === "noEvict" ? [] : ["    if dq and dq[0] <= i - k:", "        dq.popleft()"]),
      "    while dq and a[dq[-1]] <= x:",
      "        dq.pop()",
      "    dq.append(i)",
      `    if i >= ${from}:`,
      `        out.append(a[dq[${m === "backMax" ? "-1" : "0"}]])`,
      'print(" ".join(map(str, out)))',
    ].join("\n");
  }
  const java = lang === "java";
  const front = java ? "dq.peekFirst()" : "dq.front()";
  const back = java ? "dq.peekLast()" : "dq.back()";
  const empty = java ? "dq.isEmpty()" : "dq.empty()";
  const lines = [
    java ? `int[] a = {${p.a.join(", ")}};` : `std::vector<int> a = {${p.a.join(", ")}};`,
    `int k = ${p.k}, n = ${p.a.length};`,
    java ? "Deque<Integer> dq = new ArrayDeque<>();" : "std::deque<int> dq;",
    java ? "StringBuilder s = new StringBuilder();" : "std::string s;",
    "for (int i = 0; i < n; i++) {",
    ...(m === "noEvict" ? [] : [`    if (!${empty} && ${front} <= i - k) dq.${java ? "pollFirst" : "pop_front"}();`]),
    `    while (!${empty} && a[${back}] <= a[i]) dq.${java ? "pollLast" : "pop_back"}();`,
    `    dq.${java ? "addLast" : "push_back"}(i);`,
    `    if (i >= ${from}) ${java ? `s.append(s.length() > 0 ? " " : "").append(a[${m === "backMax" ? back : front}]);` : `s += (s.empty() ? "" : " ") + std::to_string(a[${m === "backMax" ? back : front}]);`}`,
    "}",
    java ? "System.out.println(s);" : "std::cout << s << std::endl;",
  ];
  return java ? javaProg(lines, "", "import java.util.ArrayDeque;\nimport java.util.Deque;") : cppProg(lines, "", "#include <deque>\n#include <iostream>\n#include <string>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-sliding-max",
  version: "1",
  nodeIds: ["ds.queue.deque"],
  type: "output",
  subconcepts: ["deque-sliding-max", "deque-both-ends", "deque-lang-apis"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 9181);
    const difficulty = difficultyOf(seed);
    const n = { easy: 6, medium: 7, hard: 8, exam_plus: 9 }[difficulty];
    const a = Array.from({ length: n }, () => r.int(1, 20));
    const k = r.int(2, 3);
    const p: P = { a, k };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["i - k", "deque-sliding-max"], ["dq.pop()", "deque-both-ends"], ["pollLast", "deque-both-ends"], ["pop_back", "deque-both-ends"], ["deque()", "deque-lang-apis"], ["ArrayDeque", "deque-lang-apis"], ["std::deque", "deque-lang-apis"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Sliding-window maximum of [${a.join(", ")}] with window size ${k}, using a deque of indices: drop the front index once it is out of the window, pop indices of values <= a[i] from the back, push i, and once the first window is complete report a[front]. What is printed?`,
      difficulty,
      watchedVars: ["dq", "i"],
      code,
      lineTags,
      mutations: [
        { tag: "deque-sliding-misread", whyWrong: "This output never drops an index that has slid out of the window, so an old maximum keeps being reported.", code: mut("noEvict") },
        { tag: "deque-end-confused", whyWrong: "This output reads the maximum from the BACK of the deque, which is always the newest index. The deque is kept decreasing from front to back, so the maximum is at the front.", code: mut("backMax") },
        { tag: "off-by-one-bound", whyWrong: `This output starts reporting at i = ${k}, skipping the first window. The first full window ends at i = ${k} - 1.`, code: mut("lateStart") },
      ],
      explain: (answer) => `There are ${n - k + 1} windows; the deque front is always the index of the current window's maximum. Output: ${answer}`,
    };
  },
};
