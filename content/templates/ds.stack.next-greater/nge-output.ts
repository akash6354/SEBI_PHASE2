/**
 * Next greater element with a monotonic stack of indices, on random arrays that contain duplicates.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "ge" | "smaller" | "default0" | "prev";

function nge(a: number[], mut: Mut): number[] {
  const n = a.length;
  const res = Array(n).fill(mut === "default0" ? 0 : -1);
  const st: number[] = [];
  if (mut === "prev") {
    for (let i = 0; i < n; i++) {
      while (st.length && a[st[st.length - 1]] <= a[i]) st.pop();
      res[i] = st.length ? a[st[st.length - 1]] : -1;
      st.push(i);
    }
    return res;
  }
  for (let i = 0; i < n; i++) {
    const pops = (t: number) => (mut === "ge" ? a[i] >= a[t] : mut === "smaller" ? a[i] < a[t] : a[i] > a[t]);
    while (st.length && pops(st[st.length - 1])) res[st.pop()!] = a[i];
    st.push(i);
  }
  return res;
}

function makeArray(seed: number): { a: number[]; difficulty: Difficulty } | null {
  const r = prng(seed + 1299709);
  const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
  const n = { easy: r.int(5, 6), medium: r.int(6, 7), hard: r.int(7, 8), exam_plus: r.int(8, 10) }[difficulty];
  const hi = { easy: 9, medium: 9, hard: 12, exam_plus: 15 }[difficulty];
  const a = Array.from({ length: n }, () => r.int(1, hi));
  if (new Set(a).size === a.length) return null; // need a duplicate so > vs >= matters
  const ans = nge(a, null).join(" ");
  const distinct = new Set((["ge", "smaller", "default0", "prev"] as Mut[]).map((m) => nge(a, m).join(" ")).filter((x) => x !== ans));
  if (distinct.size < 3) return null;
  if (difficulty !== "easy" && nge(a, "ge").join(" ") === ans) return null;
  return { a, difficulty };
}

function program(lang: Lang, a: number[], mut: Mut): string {
  const arr = a.join(", ");
  const init = mut === "default0" ? "0" : "-1";
  if (lang === "python") {
    const body = mut === "prev"
      ? ["        while st and a[st[-1]] <= a[i]:", "            st.pop()", "        res[i] = a[st[-1]] if st else -1", "        st.append(i)"]
      : [`        while st and a[i] ${mut === "ge" ? ">=" : mut === "smaller" ? "<" : ">"} a[st[-1]]:`, "            res[st.pop()] = a[i]", "        st.append(i)"];
    return [
      "def next_greater(a):",
      `    res = [${init}] * len(a)`,
      "    st = []",
      "    for i in range(len(a)):",
      ...body,
      "    return res",
      "",
      `print(*next_greater([${arr}]))`,
    ].join("\n");
  }
  const cmp = mut === "ge" ? ">=" : mut === "smaller" ? "<" : ">";
  if (lang === "c") {
    const body = mut === "prev"
      ? ["        while (top >= 0 && a[st[top]] <= a[i]) top--;", "        res[i] = top >= 0 ? a[st[top]] : -1;", "        st[++top] = i;"]
      : [`        while (top >= 0 && a[i] ${cmp} a[st[top]]) res[st[top--]] = a[i];`, "        st[++top] = i;"];
    return [
      "#include <stdio.h>",
      "int main(void) {",
      `    int a[] = {${arr}};`,
      "    int n = (int)(sizeof a / sizeof a[0]);",
      "    int res[16], st[16], top = -1;",
      `    for (int i = 0; i < n; i++) res[i] = ${init};`,
      "    for (int i = 0; i < n; i++) {",
      ...body,
      "    }",
      "    for (int i = 0; i < n; i++) printf(i ? \" %d\" : \"%d\", res[i]);",
      "    printf(\"\\n\");",
      "    return 0;",
      "}",
    ].join("\n");
  }
  if (lang === "cpp") {
    const body = mut === "prev"
      ? ["        while (!st.empty() && a[st.top()] <= a[i]) st.pop();", "        res[i] = st.empty() ? -1 : a[st.top()];", "        st.push(i);"]
      : [`        while (!st.empty() && a[i] ${cmp} a[st.top()]) { res[st.top()] = a[i]; st.pop(); }`, "        st.push(i);"];
    return [
      "#include <iostream>",
      "#include <stack>",
      "#include <vector>",
      "int main() {",
      `    std::vector<int> a = {${arr}};`,
      "    int n = (int)a.size();",
      `    std::vector<int> res(n, ${init});`,
      "    std::stack<int> st;",
      "    for (int i = 0; i < n; i++) {",
      ...body,
      "    }",
      "    for (int i = 0; i < n; i++) std::cout << (i ? \" \" : \"\") << res[i];",
      "    std::cout << std::endl;",
      "    return 0;",
      "}",
    ].join("\n");
  }
  const body = mut === "prev"
    ? ["            while (!st.isEmpty() && a[st.peek()] <= a[i]) st.pop();", "            res[i] = st.isEmpty() ? -1 : a[st.peek()];", "            st.push(i);"]
    : [`            while (!st.isEmpty() && a[i] ${cmp} a[st.peek()]) res[st.pop()] = a[i];`, "            st.push(i);"];
  return [
    "import java.util.ArrayDeque;",
    "import java.util.Arrays;",
    "public class Main {",
    "    public static void main(String[] args) {",
    `        int[] a = {${arr}};`,
    "        int[] res = new int[a.length];",
    `        Arrays.fill(res, ${init});`,
    "        ArrayDeque<Integer> st = new ArrayDeque<>();",
    "        for (int i = 0; i < a.length; i++) {",
    ...body,
    "        }",
    "        StringBuilder out = new StringBuilder();",
    "        for (int i = 0; i < res.length; i++) out.append(i > 0 ? \" \" : \"\").append(res[i]);",
    "        System.out.println(out);",
    "    }",
    "}",
  ].join("\n");
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];
const WHY: Record<Exclude<Mut, null>, [string, string]> = {
  ge: ["lt-vs-le", "This pops on >=, so an EQUAL later value is reported as 'greater'. The next greater element must be strictly greater; equal values stay on the stack."],
  smaller: ["monotonic-stack-direction", "This pops when the new value is SMALLER, which computes the next smaller element. For the next greater element a waiting index is resolved when a larger value arrives."],
  default0: ["nge-default-value", "Elements that never find a greater value to their right must get -1. These are the indices still on the stack at the end; here they were left at 0."],
  prev: ["wrong-traversal-order", "This gives the nearest greater element to the LEFT (previous greater). The question asks for the next greater element, to the right."],
};

export const template: Template = {
  id: "tpl-stk-nge",
  version: "1",
  nodeIds: ["ds.stack.next-greater"],
  type: "output",
  subconcepts: ["monotonic-stack", "next-greater-element"],
  languages: LANGS,
  seeds: 160,
  generate(seed) {
    const g = makeArray(seed);
    if (!g) return null;
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, g.a, null);
      lineTags[l] = tagLines(code[l]!, [
        ["a[i] > a[st", "monotonic-stack"],
        ["res[st", "next-greater-element"],
        ["[-1] * len(a)", "next-greater-element"],
        ["res[i] = -1", "next-greater-element"],
        ["(n, -1)", "next-greater-element"],
        ["Arrays.fill(res, -1)", "next-greater-element"],
        ["st.append(i)", "monotonic-stack"],
        ["st[++top] = i", "monotonic-stack"],
        ["st.push(i)", "monotonic-stack"],
      ]);
    }
    return {
      params: { a: g.a },
      stem: `For each element of [${g.a.join(", ")}], the program finds the next STRICTLY greater element to its right (-1 if none). What does it print?`,
      difficulty: g.difficulty,
      watchedVars: ["st", "res"],
      code,
      lineTags,
      mutations: (Object.keys(WHY) as Exclude<Mut, null>[]).map((m) => ({
        tag: WHY[m][0],
        whyWrong: WHY[m][1],
        code: Object.fromEntries(LANGS.map((l) => [l, program(l, g.a, m)])),
      })),
      explain: (answer) => {
        const lines: string[] = [];
        const st: number[] = [];
        for (let i = 0; i < g.a.length; i++) {
          const popped: number[] = [];
          while (st.length && g.a[i] > g.a[st[st.length - 1]]) popped.push(st.pop()!);
          st.push(i);
          lines.push(`i=${i} (${g.a[i]}): ${popped.length ? `resolves ${popped.map((k) => `a[${k}]=${g.a[k]}`).join(", ")} → ${g.a[i]}; ` : ""}stack of values ${st.map((k) => g.a[k]).join(" ")}`);
        }
        return `The stack holds indices still waiting for a greater value; their values never increase from bottom to top. When a[i] is strictly greater than the value on top, that index is resolved with a[i] and popped (repeat). Indices left at the end keep -1.\n${lines.join("\n")}\nResult: ${answer}`;
      },
    };
  },
};
