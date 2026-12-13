/**
 * Trace questions on the monotonic stack: which VALUES are waiting on the stack right after index k?
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "ge" | "smaller" | "nopop";

function waiting(a: number[], k: number, mut: Mut): number[] {
  const st: number[] = [];
  for (let i = 0; i <= k; i++) {
    const pops = (t: number) => (mut === "ge" ? a[i] >= a[t] : mut === "smaller" ? a[i] < a[t] : mut === "nopop" ? false : a[i] > a[t]);
    while (st.length && pops(st[st.length - 1])) st.pop();
    st.push(i);
  }
  return st.map((i) => a[i]);
}

function program(lang: Lang, a: number[], k: number, mut: Mut): string {
  const arr = a.join(", ");
  const cmp = mut === "ge" ? ">=" : mut === "smaller" ? "<" : ">";
  if (lang === "python") {
    const loop = mut === "nopop" ? ["    if st and a[i] > a[st[-1]]:", "        res[st[-1]] = a[i]"] : [`    while st and a[i] ${cmp} a[st[-1]]:`, "        res[st.pop()] = a[i]"];
    return [
      `a = [${arr}]`,
      "res = [-1] * len(a)",
      "st = []",
      "for i in range(len(a)):",
      ...loop,
      "    st.append(i)",
      `    if i == ${k}:`,
      "        print(*[a[j] for j in st])",
      "        break",
    ].join("\n");
  }
  if (lang === "c") {
    const loop = mut === "nopop" ? "        if (top >= 0 && a[i] > a[st[top]]) res[st[top]] = a[i];" : `        while (top >= 0 && a[i] ${cmp} a[st[top]]) res[st[top--]] = a[i];`;
    return [
      "#include <stdio.h>",
      "int main(void) {",
      `    int a[] = {${arr}};`,
      "    int n = (int)(sizeof a / sizeof a[0]);",
      "    int res[16], st[16], top = -1;",
      "    for (int i = 0; i < n; i++) res[i] = -1;",
      "    for (int i = 0; i < n; i++) {",
      loop,
      "        st[++top] = i;",
      `        if (i == ${k}) {`,
      "            for (int j = 0; j <= top; j++) printf(j ? \" %d\" : \"%d\", a[st[j]]);",
      "            printf(\"\\n\");",
      "            break;",
      "        }",
      "    }",
      "    return res[0] == -2;",
      "}",
    ].join("\n");
  }
  if (lang === "cpp") {
    const loopCpp = mut === "nopop"
      ? ["        if (!st.empty() && a[i] > a[st.back()]) res[st.back()] = a[i];"]
      : [`        while (!st.empty() && a[i] ${cmp} a[st.back()]) {`, "            res[st.back()] = a[i];", "            st.pop_back();", "        }"];
    return [
      "#include <iostream>",
      "#include <vector>",
      "int main() {",
      `    std::vector<int> a = {${arr}};`,
      "    std::vector<int> res(a.size(), -1), st;",
      "    for (int i = 0; i < (int)a.size(); i++) {",
      ...loopCpp,
      "        st.push_back(i);",
      `        if (i == ${k}) {`,
      "            for (size_t j = 0; j < st.size(); j++) std::cout << (j ? \" \" : \"\") << a[st[j]];",
      "            std::cout << std::endl;",
      "            break;",
      "        }",
      "    }",
      "    return 0;",
      "}",
    ].join("\n");
  }
  const loop = mut === "nopop" ? "            if (!st.isEmpty() && a[i] > a[st.peek()]) res[st.peek()] = a[i];" : `            while (!st.isEmpty() && a[i] ${cmp} a[st.peek()]) res[st.pop()] = a[i];`;
  return [
    "import java.util.*;",
    "public class Main {",
    "    public static void main(String[] args) {",
    `        int[] a = {${arr}};`,
    "        int[] res = new int[a.length];",
    "        Arrays.fill(res, -1);",
    "        ArrayDeque<Integer> st = new ArrayDeque<>();",
    "        for (int i = 0; i < a.length; i++) {",
    loop,
    "            st.push(i);",
    `            if (i == ${k}) {`,
    "                List<Integer> v = new ArrayList<>();",
    "                for (int j : st) v.add(0, a[j]);",
    "                StringBuilder s = new StringBuilder();",
    "                for (int x : v) s.append(s.length() > 0 ? \" \" : \"\").append(x);",
    "                System.out.println(s);",
    "                break;",
    "            }",
    "        }",
    "    }",
    "}",
  ].join("\n");
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];
const WHY: Record<Exclude<Mut, null>, [string, string]> = {
  ge: ["lt-vs-le", "This pops on >=, so an equal value removes the earlier one. Only strictly greater values resolve (and pop) a waiting index."],
  smaller: ["monotonic-stack-direction", "This pops when a SMALLER value arrives (next smaller element). For the next greater element, larger values pop the smaller ones."],
  nopop: ["stack-pop-is-peek", "This resolves at most one index and never removes it, so resolved indices stay on the stack. Every resolved index must be popped, repeatedly."],
};

export const template: Template = {
  id: "tpl-stk-nge-trace",
  version: "1",
  nodeIds: ["ds.stack.next-greater"],
  type: "trace",
  subconcepts: ["monotonic-stack", "next-greater-element"],
  languages: LANGS,
  seeds: 200,
  generate(seed) {
    const r = prng(seed + 424242);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const n = { easy: 5, medium: 6, hard: 7, exam_plus: r.int(8, 10) }[difficulty];
    const a = Array.from({ length: n }, () => r.int(1, difficulty === "easy" ? 9 : 12));
    const k = r.int(Math.floor(n / 2), n - 2);
    const ans = waiting(a, k, null);
    if (ans.length < (difficulty === "easy" ? 1 : 2)) return null;
    const lines: string[] = [];
    const st: number[] = [];
    for (let i = 0; i <= k; i++) {
      while (st.length && a[i] > a[st[st.length - 1]]) st.pop();
      st.push(i);
      lines.push(`i=${i} (${a[i]}): waiting values ${st.map((j) => a[j]).join(" ")}`);
    }
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, a, k, null);
      lineTags[l] = tagLines(code[l]!, [["a[i] > a[st", "monotonic-stack"], ["res[st", "next-greater-element"], ["st.append(i)", "monotonic-stack"], ["st[++top] = i", "monotonic-stack"], ["st.push(i)", "monotonic-stack"], ["st.push_back(i)", "monotonic-stack"]]);
    }
    return {
      params: { a, k },
      stem: `a = [${a.join(", ")}]. The program runs the next-greater-element loop and stops after index ${k}, printing the VALUES of the indices still on the stack (bottom → top). What does it print?`,
      difficulty,
      watchedVars: ["st", "res"],
      code,
      lineTags,
      mutations: (Object.keys(WHY) as Exclude<Mut, null>[]).map((m) => ({ tag: WHY[m][0], whyWrong: WHY[m][1], code: Object.fromEntries(LANGS.map((l) => [l, program(l, a, k, m)])) })),
      explain: (answer) => `Each new value pops every waiting index with a strictly smaller value, then waits itself. The waiting values never increase from bottom to top.\n${lines.join("\n")}\nOutput: ${answer}`,
    };
  },
};
