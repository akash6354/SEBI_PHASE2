/**
 * Output questions on the Josephus elimination simulated with a queue: rotate k - 1 people from the front to the
 * back, then remove the front person; repeat until one is left. The program prints the elimination order and
 * the survivor. Wrong options are executed mutations: rotating k people (one too many), rotating k - 2 (one too
 * few), and taking people from the back (a stack) instead of the front.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "rotK" | "rotK2" | "stack";
type P = { n: number; k: number; st: number };

function program(lang: Lang, p: P, m: Mut): string {
  const rot = m === "rotK" ? "k" : m === "rotK2" ? "k - 2" : "k - 1";
  if (lang === "python") {
    return [
      "from collections import deque",
      "",
      `n, k = ${p.n}, ${p.k}`,
      `q = deque(range(1, n + 1))`,
      ...(p.st ? [`q.rotate(-${p.st})  # counting starts at person ${p.st + 1}`] : []),
      "order = []",
      "while len(q) > 1:",
      `    for _ in range(${rot}):`,
      `        q.append(q.${m === "stack" ? "pop" : "popleft"}())`,
      `    order.append(q.${m === "stack" ? "pop" : "popleft"}())`,
      'print(" ".join(map(str, order)), "survivor=" + str(q[0]))',
    ].join("\n");
  }
  const java = lang === "java";
  const take = m === "stack" ? (java ? "q.pollLast()" : "takeBack(q)") : java ? "q.pollFirst()" : "takeFront(q)";
  const lines = [
    `int n = ${p.n}, k = ${p.k};`,
    java ? "Deque<Integer> q = new ArrayDeque<>();" : "std::deque<int> q;",
    `for (int i = 1; i <= n; i++) q.${java ? "addLast" : "push_back"}(i);`,
    ...(p.st ? [`for (int r = 0; r < ${p.st}; r++) q.${java ? "addLast" : "push_back"}(${java ? "q.pollFirst()" : "takeFront(q)"}); // counting starts at person ${p.st + 1}`] : []),
    java ? "StringBuilder s = new StringBuilder();" : "std::string s;",
    `while (q.size() > 1) { for (int r = 0; r < ${rot}; r++) q.${java ? "addLast" : "push_back"}(${take}); int out = ${take}; ${java ? "s.append(out).append(\" \");" : "s += std::to_string(out) + \" \";"} }`,
    java ? 'System.out.println(s + "survivor=" + q.peekFirst());' : 'std::cout << s << "survivor=" << q.front() << std::endl;',
  ];
  const helper = "int takeFront(std::deque<int> &q) { int x = q.front(); q.pop_front(); return x; }\nint takeBack(std::deque<int> &q) { int x = q.back(); q.pop_back(); return x; }";
  return java ? javaProg(lines, "", "import java.util.ArrayDeque;\nimport java.util.Deque;") : cppProg(lines, helper, "#include <deque>\n#include <iostream>\n#include <string>");
}

export const template: Template = {
  id: "tpl-josephus-queue",
  version: "1",
  nodeIds: ["ds.queue.applications"],
  type: "output",
  subconcepts: ["josephus", "round-robin"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 2663);
    const difficulty = difficultyOf(seed);
    const n = { easy: 5, medium: 6, hard: 7, exam_plus: 8 }[difficulty];
    const k = r.int(2, 4);
    const p: P = { n, k, st: difficulty === "easy" ? 0 : r.int(0, n - 1) };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["k - 1", "josephus"], ["q.append(q.popleft())", "round-robin"], ["addLast(q.pollFirst())", "round-robin"], ["push_back(takeFront(q))", "round-robin"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Josephus with n = ${n} people (1..${n}) and k = ${k}, counting from person ${p.st + 1}: a queue moves ${k} - 1 people from the front to the back, then the front person is removed; this repeats until one is left. The program prints the elimination order and the survivor. What is printed?`,
      difficulty,
      watchedVars: ["q", "order"],
      code,
      lineTags,
      mutations: [
        { tag: "josephus-offby-one", whyWrong: `This output rotates ${k} people before each removal, so it removes the person after the k-th. Counting k includes the person removed: rotate k - 1.`, code: mut("rotK") },
        { tag: "josephus-rotate-short", whyWrong: `This output rotates only k - 2 people, removing the (k-1)-th person instead of the k-th.`, code: mut("rotK2") },
        { tag: "queue-lifo-confused", whyWrong: "This output takes people from the back of the queue, like a stack. The circle is modelled FIFO: rotate from the front, remove from the front.", code: mut("stack") },
      ],
      explain: (answer) => `Each round moves ${k - 1} people to the back and removes the next one, which is the k-th counted. Output: ${answer}`,
    };
  },
};
