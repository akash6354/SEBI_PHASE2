/**
 * Output questions on iterative traversals of a tree stored as a level-order array (children of i at 2i + 1 and
 * 2i + 2, -1 = empty). Level order uses a FIFO queue; iterative preorder uses a stack, pushing the RIGHT child
 * before the left so the left subtree is visited first.
 * Wrong options are executed mutations: the level-order queue replaced by a stack, the preorder pushes swapped,
 * and the stack loop written as the inorder loop.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, bstArray, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "levelStack" | "leftFirst" | "inorder";
type P = { t: number[] };

function program(lang: Lang, p: P, m: Mut): string {
  if (lang === "python") {
    const pre = m === "inorder"
      ? ["st, i, pre = [], 0, []", "while st or ok(i):", "    while ok(i):", "        st.append(i)", "        i = 2 * i + 1", "    i = st.pop()", "    pre.append(t[i])", "    i = 2 * i + 2"]
      : ["st, pre = [0], []", "while st:", "    i = st.pop()", "    pre.append(t[i])", ...(m === "leftFirst" ? ["    for c in (2 * i + 1, 2 * i + 2):"] : ["    for c in (2 * i + 2, 2 * i + 1):"]), "        if ok(c):", "            st.append(c)"];
    return [
      "from collections import deque",
      "",
      `t = [${p.t.join(", ")}]`,
      "ok = lambda i: i < len(t) and t[i] != -1",
      "q, level = deque([0]), []",
      "while q:",
      `    i = q.${m === "levelStack" ? "pop" : "popleft"}()`,
      "    level.append(t[i])",
      "    for c in (2 * i + 1, 2 * i + 2):",
      "        if ok(c):",
      "            q.append(c)",
      ...pre,
      'print("level=" + ",".join(map(str, level)), "pre=" + ",".join(map(str, pre)))',
    ].join("\n");
  }
  const java = lang === "java";
  const n = p.t.length;
  const add = (q: string, x: string) => (java ? `${q}.addLast(${x})` : `${q}.push_back(${x})`);
  const takeFront = java ? "q.pollFirst()" : "front(q)";
  const takeBack = (s: string) => (java ? `${s}.pollLast()` : `back(${s})`);
  const app = (s: string, x: string) => (java ? `${s}.append(${s}.length() > 0 ? "," : "").append(${x});` : `${s} += (${s}.empty() ? "" : ",") + std::to_string(${x});`);
  const preLines = m === "inorder"
    ? [`int i = 0;`, `while (!st.${java ? "isEmpty" : "empty"}() || ok(i)) { while (ok(i)) { ${add("st", "i")}; i = 2 * i + 1; } i = ${takeBack("st")}; ${app("pre", "t[i]")} i = 2 * i + 2; }`]
    : [`${add("st", "0")};`, `while (!st.${java ? "isEmpty" : "empty"}()) { int i = ${takeBack("st")}; ${app("pre", "t[i]")} ${m === "leftFirst" ? `if (ok(2 * i + 1)) ${add("st", "2 * i + 1")}; if (ok(2 * i + 2)) ${add("st", "2 * i + 2")};` : `if (ok(2 * i + 2)) ${add("st", "2 * i + 2")}; if (ok(2 * i + 1)) ${add("st", "2 * i + 1")};`} }`];
  const lines = [
    java ? "Deque<Integer> q = new ArrayDeque<>(), st = new ArrayDeque<>();" : "std::deque<int> q, st;",
    java ? "StringBuilder level = new StringBuilder(), pre = new StringBuilder();" : "std::string level, pre;",
    `${add("q", "0")};`,
    `while (!q.${java ? "isEmpty" : "empty"}()) { int i = ${m === "levelStack" ? takeBack("q") : takeFront}; ${app("level", "t[i]")} if (ok(2 * i + 1)) ${add("q", "2 * i + 1")}; if (ok(2 * i + 2)) ${add("q", "2 * i + 2")}; }`,
    ...preLines,
    java ? 'System.out.println("level=" + level + " pre=" + pre);' : 'std::cout << "level=" << level << " pre=" << pre << std::endl;',
  ];
  const helper = java
    ? [`    static int[] t = {${p.t.join(", ")}};`, `    static boolean ok(int i) { return i < ${n} && t[i] != -1; }`].join("\n")
    : [`int t[] = {${p.t.join(", ")}};`, `bool ok(int i) { return i < ${n} && t[i] != -1; }`, "int front(std::deque<int> &d) { int x = d.front(); d.pop_front(); return x; }", "int back(std::deque<int> &d) { int x = d.back(); d.pop_back(); return x; }"].join("\n");
  return java ? javaProg(lines, helper, "import java.util.ArrayDeque;\nimport java.util.Deque;") : cppProg(lines, helper, "#include <deque>\n#include <iostream>\n#include <string>");
}

export const template: Template = {
  id: "tpl-queue-stack-walks",
  version: "1",
  nodeIds: ["ds.bt.iterative-level"],
  type: "output",
  subconcepts: ["level-order-queue", "iterative-preorder-stack", "iterative-inorder-stack"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 3433);
    const difficulty = difficultyOf(seed);
    const n = { easy: 5, medium: 6, hard: 7, exam_plus: 8 }[difficulty];
    const t = bstArray(r.shuffle(Array.from({ length: 40 }, (_, x) => x + 1)).slice(0, n), 3);
    if (!t) return null;
    const p: P = { t };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["popleft", "level-order-queue"], ["pollFirst", "level-order-queue"], ["front(q)", "level-order-queue"], ["(2 * i + 2, 2 * i + 1)", "iterative-preorder-stack"], ["if (ok(2 * i + 2))", "iterative-preorder-stack"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `A binary tree is stored level by level as t = [${t.join(", ")}] (children of index i at 2i + 1 and 2i + 2; -1 = empty). The program prints its level order (FIFO queue) and its preorder (stack, pushing the right child before the left). What is printed?`,
      difficulty,
      watchedVars: ["q", "st", "i"],
      code,
      lineTags,
      mutations: [
        { tag: "level-order-stack-confused", whyWrong: "This level order takes nodes from the BACK of the container, which is depth-first. Level order needs a FIFO queue.", code: mut("levelStack") },
        { tag: "preorder-push-order", whyWrong: "This preorder pushes the left child first, so the right child is popped (visited) first. Push right, then left.", code: mut("leftFirst") },
        { tag: "wrong-traversal-order", whyWrong: "This 'preorder' is the inorder sequence: it visits a node only after walking down its left side. Preorder visits the node as soon as it is popped.", code: mut("inorder") },
      ],
      explain: (answer) => `The queue visits the tree level by level, left to right. The stack visits each node when popped and pushes right before left, so the left subtree comes first. Output: ${answer}`,
    };
  },
};
