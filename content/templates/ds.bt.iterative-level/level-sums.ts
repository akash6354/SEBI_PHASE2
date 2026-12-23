/**
 * Output questions on processing a tree level by level with a queue: take the queue's current size as the number
 * of nodes on this level, pop exactly that many (summing them and enqueuing their children), and record the sum.
 * The tree is stored level by level (children of i at 2i + 1 / 2i + 2, -1 = empty). The program prints each
 * level's sum and the widest level's width. Wrong options are executed mutations: the level size re-read inside
 * the loop (levels merge), a stack used instead of the queue, and the width counted one too high.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, bstArray, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "liveSize" | "stack" | "widthPlusOne";
type P = { t: number[] };

function program(lang: Lang, p: P, m: Mut): string {
  if (lang === "python") {
    const take = m === "stack" ? "q.pop()" : "q.popleft()";
    const loop = m === "liveSize" ? ["    s, k = 0, 0", "    while k < len(q):", `        i = ${take}`, "        s += t[i]", "        for c in (2 * i + 1, 2 * i + 2):", "            if ok(c):", "                q.append(c)", "        k += 1"] : ["    size, s = len(q), 0", "    for _ in range(size):", `        i = ${take}`, "        s += t[i]", "        for c in (2 * i + 1, 2 * i + 2):", "            if ok(c):", "                q.append(c)"];
    return [
      "from collections import deque",
      "",
      `t = [${p.t.join(", ")}]`,
      "ok = lambda i: i < len(t) and t[i] != -1",
      "q, sums, width = deque([0]), [], 0",
      "while q:",
      `    width = max(width, len(q)${m === "widthPlusOne" ? " + 1" : ""})`,
      ...loop,
      "    sums.append(s)",
      'print(",".join(map(str, sums)), "width=" + str(width))',
    ].join("\n");
  }
  const java = lang === "java";
  const take = m === "stack" ? (java ? "q.pollLast()" : "back(q)") : java ? "q.pollFirst()" : "front(q)";
  const add = (x: string) => (java ? `q.addLast(${x})` : `q.push_back(${x})`);
  const sz = java ? "q.size()" : "(int) q.size()";
  const mx = java ? "Math.max" : "std::max";
  const inner = `int i = ${take}; s += t[i]; if (ok(2 * i + 1)) ${add("2 * i + 1")}; if (ok(2 * i + 2)) ${add("2 * i + 2")};`;
  const levelLoop = m === "liveSize" ? `for (int k = 0; k < ${sz}; k++) { ${inner} }` : `int size = ${sz}; for (int k = 0; k < size; k++) { ${inner} }`;
  const helper = [
    java ? `    static int[] t = {${p.t.join(", ")}};` : `int t[] = {${p.t.join(", ")}};`,
    `${java ? "    static boolean" : "bool"} ok(int i) { return i < ${p.t.length} && t[i] != -1; }`,
    ...(java ? [] : ["int front(std::deque<int> &d) { int x = d.front(); d.pop_front(); return x; }", "int back(std::deque<int> &d) { int x = d.back(); d.pop_back(); return x; }"]),
  ].join("\n");
  const lines = [
    java ? "ArrayDeque<Integer> q = new ArrayDeque<>();" : "std::deque<int> q;",
    `${add("0")};`,
    "int width = 0;",
    java ? "StringBuilder sums = new StringBuilder();" : "std::string sums;",
    `while (!q.${java ? "isEmpty" : "empty"}()) { width = ${mx}(width, ${sz}${m === "widthPlusOne" ? " + 1" : ""}); int s = 0; ${levelLoop} ${java ? 'sums.append(sums.length() > 0 ? "," : "").append(s);' : 'sums += (sums.empty() ? "" : ",") + std::to_string(s);'} }`,
    java ? 'System.out.println(sums + " width=" + width);' : 'std::cout << sums << " width=" << width << std::endl;',
  ];
  return java ? javaProg(lines, helper, "import java.util.ArrayDeque;") : cppProg(lines, helper, "#include <algorithm>\n#include <deque>\n#include <iostream>\n#include <string>");
}

export const template: Template = {
  id: "tpl-level-sums",
  version: "1",
  nodeIds: ["ds.bt.iterative-level"],
  type: "output",
  subconcepts: ["level-by-level", "level-order-queue"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 3767);
    const difficulty = difficultyOf(seed);
    const n = { easy: 5, medium: 6, hard: 7, exam_plus: 9 }[difficulty];
    const t = bstArray(r.shuffle(Array.from({ length: 40 }, (_, x) => x + 1)).slice(0, n), 3);
    if (!t) return null;
    const p: P = { t };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["size", "level-by-level"], ["popleft", "level-order-queue"], ["pollFirst", "level-order-queue"], ["front(q)", "level-order-queue"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `A binary tree is stored level by level as t = [${t.join(", ")}] (children of i at 2i + 1 and 2i + 2; -1 = empty). Using a queue, the program takes the queue's size at the start of each level, pops exactly that many nodes (adding their values and enqueuing their children), and records the sum. It prints the level sums and the largest number of nodes on one level. What is printed?`,
      difficulty,
      watchedVars: ["q", "size", "s"],
      code,
      lineTags,
      mutations: [
        { tag: "zigzag-confused", whyWrong: "This output re-reads the queue size inside the loop, so children enqueued during a level are processed in the same level and the levels merge. Freeze the level's size before popping.", code: mut("liveSize") },
        { tag: "level-order-stack-confused", whyWrong: "This output pops from the back (a stack), which mixes nodes from different levels. Level order needs FIFO.", code: mut("stack") },
        { tag: "level-width-miscount", whyWrong: "This output counts one more node than the queue holds when a level starts. The width is exactly the queue size at that moment.", code: mut("widthPlusOne") },
      ],
      explain: (answer) => `At the start of each level the queue holds exactly that level's nodes, so popping that many and enqueuing their children separates the levels. Output: ${answer}`,
    };
  },
};
