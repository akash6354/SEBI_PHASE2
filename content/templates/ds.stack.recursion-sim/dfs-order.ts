/**
 * Iterative depth-first (preorder) traversal of random trees with an explicit stack, children pushed in reverse.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "natural" | "queue" | "visitpush";

function makeTree(seed: number): { kids: number[][]; difficulty: Difficulty } | null {
  const r = prng(seed + 271828);
  const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
  const n = { easy: 5, medium: 7, hard: 8, exam_plus: r.int(9, 11) }[difficulty];
  const kids: number[][] = Array.from({ length: n + 1 }, () => []);
  for (let v = 2; v <= n; v++) {
    const parent = r.int(1, Math.min(v - 1, difficulty === "easy" ? 3 : v - 1));
    if (kids[parent].length >= 3) return null;
    kids[parent].push(v);
  }
  if (kids[1].length < 2) return null;
  return { kids, difficulty };
}

function order(kids: number[][], mut: Mut): number[] {
  const out: number[] = [];
  if (mut === "visitpush") {
    const st = [1]; out.push(1);
    while (st.length) { const v = st.pop()!; for (const c of [...kids[v]].reverse()) { out.push(c); st.push(c); } }
    return out;
  }
  const st = [1];
  while (st.length) {
    const v = mut === "queue" ? st.shift()! : st.pop()!;
    out.push(v);
    const cs = mut === "natural" || mut === "queue" ? kids[v] : [...kids[v]].reverse();
    st.push(...cs);
  }
  return out;
}

function program(lang: Lang, kids: number[][], mut: Mut): string {
  const n = kids.length - 1;
  if (lang === "python") {
    const dict = `{${kids.map((c, v) => (v > 0 && c.length ? `${v}: [${c.join(", ")}]` : "")).filter(Boolean).join(", ")}}`;
    if (mut === "visitpush") {
      return [
        `kids = ${dict}`,
        "st, out = [1], [1]",
        "while st:",
        "    v = st.pop()",
        "    for c in reversed(kids.get(v, [])):",
        "        out.append(c)",
        "        st.append(c)",
        "print(*out)",
      ].join("\n");
    }
    return [
      `kids = ${dict}`,
      "st, out = [1], []",
      "while st:",
      `    v = st.pop(${mut === "queue" ? "0" : ""})`,
      "    out.append(v)",
      `    for c in ${mut === "natural" || mut === "queue" ? "kids.get(v, [])" : "reversed(kids.get(v, []))"}:`,
      "        st.append(c)",
      "print(*out)",
    ].join("\n");
  }
  const rows = kids.map((c) => `{${c.join(", ")}}`).join(", ");
  const counts = kids.map((c) => c.length).join(", ");
  if (lang === "c") {
    const pushLoop = mut === "natural" || mut === "queue" ? "for (int j = 0; j < cnt[v]; j++)" : "for (int j = cnt[v] - 1; j >= 0; j--)";
    return [
      "#include <stdio.h>",
      `int kids[${n + 1}][3] = {${kids.map((c) => `{${[...c, 0, 0, 0].slice(0, 3).join(", ")}}`).join(", ")}};`,
      `int cnt[${n + 1}] = {${counts}};`,
      "int main(void) {",
      "    int st[32], top = -1, head = 0, first = 1;",
      `    st[++top] = 1;${mut === "visitpush" ? " printf(\"1\"); first = 0;" : ""}`,
      `    while (${mut === "queue" ? "head <= top" : "top >= 0"}) {`,
      `        int v = ${mut === "queue" ? "st[head++]" : "st[top--]"};`,
      ...(mut === "visitpush" ? [] : ["        printf(first ? \"%d\" : \" %d\", v);", "        first = 0;"]),
      `        ${pushLoop} {`,
      ...(mut === "visitpush" ? ["            printf(\" %d\", kids[v][j]);"] : []),
      "            st[++top] = kids[v][j];",
      "        }",
      "    }",
      "    printf(\"\\n\");",
      "    return head < 0 || first < 0;",
      "}",
    ].join("\n");
  }
  if (lang === "cpp") {
    const q = mut === "queue";
    const vp = mut === "visitpush";
    const loopCpp = mut === "natural" || q ? "for (size_t j = 0; j < kids[v].size(); j++)" : "for (int j = (int)kids[v].size() - 1; j >= 0; j--)";
    return [
      "#include <iostream>",
      "#include <vector>",
      "int main() {",
      `    std::vector<std::vector<int>> kids = {${rows}};`,
      "    std::vector<int> st = {1};",
      ...(q ? ["    size_t head = 0;"] : []),
      ...(vp ? ["    std::cout << 1;"] : ["    bool first = true;"]),
      `    while (${q ? "head < st.size()" : "!st.empty()"}) {`,
      ...(q ? ["        int v = st[head++];"] : ["        int v = st.back();", "        st.pop_back();"]),
      ...(vp ? [] : ["        std::cout << (first ? \"\" : \" \") << v;", "        first = false;"]),
      `        ${loopCpp} {`,
      ...(vp ? ["            std::cout << ' ' << kids[v][j];"] : []),
      "            st.push_back(kids[v][j]);",
      "        }",
      "    }",
      "    std::cout << std::endl;",
      "    return 0;",
      "}",
    ].join("\n");
  }
  const pushLoop = mut === "natural" || mut === "queue" ? "for (int j = 0; j < kids[v].length; j++)" : "for (int j = kids[v].length - 1; j >= 0; j--)";
  return [
    "import java.util.ArrayDeque;",
    "public class Main {",
    "    public static void main(String[] args) {",
    `        int[][] kids = {${rows}};`,
    "        ArrayDeque<Integer> st = new ArrayDeque<>();",
    "        StringBuilder out = new StringBuilder();",
    `        st.push(1);${mut === "visitpush" ? " out.append(1);" : ""}`,
    "        while (!st.isEmpty()) {",
    `            int v = ${mut === "queue" ? "st.pollLast()" : "st.pop()"};`,
    ...(mut === "visitpush" ? [] : ["            out.append(out.length() > 0 ? \" \" : \"\").append(v);"]),
    `            ${pushLoop} {`,
    ...(mut === "visitpush" ? ["                out.append(' ').append(kids[v][j]);"] : []),
    "                st.push(kids[v][j]);",
    "            }",
    "        }",
    "        System.out.println(out);",
    "    }",
    "}",
  ].join("\n");
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];
const WHY: Record<Exclude<Mut, null>, [string, string]> = {
  natural: ["stack-push-order-reversal", "This pushes the children in their natural order, so the LAST child is on top and is visited first. Pushing them in reverse keeps the first child on top."],
  queue: ["stack-fifo-confusion", "This takes work from the front (a queue), which visits level by level (breadth-first). A stack goes deep first, like recursion."],
  visitpush: ["wrong-traversal-order", "This records a node when it is PUSHED rather than when it is popped, so all children of a node are listed before any of their own children."],
};

export const template: Template = {
  id: "tpl-stk-dfs-order",
  version: "1",
  nodeIds: ["ds.stack.recursion-sim"],
  type: "output",
  subconcepts: ["explicit-stack-dfs", "push-order-reversal", "recursion-to-stack"],
  languages: LANGS,
  seeds: 160,
  generate(seed) {
    const g = makeTree(seed);
    if (!g) return null;
    const ans = order(g.kids, null).join(" ");
    const distinct = new Set((["natural", "queue", "visitpush"] as Mut[]).map((m) => order(g.kids, m).join(" ")).filter((x) => x !== ans));
    if (distinct.size < 3) return null;
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, g.kids, null);
      lineTags[l] = tagLines(code[l]!, [["st.pop()", "explicit-stack-dfs"], ["st[top--]", "explicit-stack-dfs"], ["reversed(", "push-order-reversal"], ["cnt[v] - 1", "push-order-reversal"], ["length - 1", "push-order-reversal"], ["st.append(c)", "recursion-to-stack"], ["st[++top] = kids", "recursion-to-stack"], ["st.push(kids", "recursion-to-stack"], ["st.pop_back()", "explicit-stack-dfs"], ["size() - 1", "push-order-reversal"], ["st.push_back(kids", "recursion-to-stack"]]);
    }
    const edges = g.kids.map((c, v) => (c.length ? `${v} → ${c.join(", ")}` : "")).filter(Boolean).join("; ");
    return {
      params: { kids: g.kids },
      stem: `Tree (children listed left to right): ${edges}. The loop pops a node, prints it and pushes its children in reverse. What does it print?`,
      difficulty: g.difficulty,
      watchedVars: ["st", "out", "v"],
      code,
      lineTags,
      mutations: (Object.keys(WHY) as Exclude<Mut, null>[]).map((m) => ({ tag: WHY[m][0], whyWrong: WHY[m][1], code: Object.fromEntries(LANGS.map((l) => [l, program(l, g.kids, m)])) })),
      explain: (answer) => `This is recursive preorder done by hand: the stack holds nodes still to visit; pushing children in reverse puts the first child on top, so each subtree is finished before its right sibling starts. Output: ${answer}`,
    };
  },
};
