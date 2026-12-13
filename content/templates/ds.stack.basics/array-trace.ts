/**
 * Trace questions on the array stack: after a sequence of operations, what is in the backing array and
 * what is top? Pop only moves top, so popped values stay visible in the array.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Op = { k: "push"; v: number } | { k: "pop" };
type Mut = null | "erase" | "peek" | "postinc";
const CAP = 5;

function makeOps(seed: number): { ops: Op[]; difficulty: Difficulty } | null {
  const r = prng(seed + 6151);
  const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
  const len = { easy: 4, medium: 6, hard: 8, exam_plus: r.int(9, 11) }[difficulty];
  const ops: Op[] = [];
  let size = 0;
  for (let i = 0; i < len; i++) {
    if (size > 0 && (size === CAP || r.chance(0.4))) { ops.push({ k: "pop" }); size--; }
    else { ops.push({ k: "push", v: r.int(1, 9) }); size++; }
  }
  if (ops.filter((o) => o.k === "pop").length < 1 || size < 1) return null;
  // A pop followed later by fewer pushes leaves a stale value visible — that is the point of the question.
  return { ops, difficulty };
}

function program(lang: Lang, ops: Op[], mut: Mut): string {
  const popBody = mut === "erase" ? { py: ["    a[top] = 0", "    top -= 1"], c: "a[top] = 0; top--;" }
    : mut === "peek" ? { py: ["    pass"], c: "(void)top;" }
    : { py: ["    top -= 1"], c: "top--;" };
  const pushPy = mut === "postinc" ? ["    a[top + 1] = x", "    top += 2", "    top -= 1"] : ["    top += 1", "    a[top] = x"];
  if (lang === "python") {
    return [
      `a = [0] * ${CAP}`,
      "top = -1",
      "def push(x):",
      "    global top",
      ...pushPy,
      "def pop():",
      "    global top",
      ...popBody.py,
      ...ops.map((o) => (o.k === "push" ? `push(${o.v})` : "pop()")),
      "print(*a, '| top =', top)",
    ].join("\n");
  }
  if (lang === "c") {
    return [
      "#include <stdio.h>",
      `int a[${CAP}], top = -1;`,
      `void push(int x) { ${mut === "postinc" ? "a[top + 1] = x; top++;" : "a[++top] = x;"} }`,
      `void pop(void) { ${popBody.c} }`,
      "int main(void) {",
      ...ops.map((o) => (o.k === "push" ? `    push(${o.v});` : "    pop();")),
      `    for (int i = 0; i < ${CAP}; i++) printf("%d ", a[i]);`,
      "    printf(\"| top = %d\\n\", top);",
      "    return 0;",
      "}",
    ].join("\n");
  }
  if (lang === "cpp") {
    return [
      "#include <iostream>",
      `int a[${CAP}], top = -1;`,
      `void push(int x) { ${mut === "postinc" ? "a[top + 1] = x; top++;" : "a[++top] = x;"} }`,
      `void pop() { ${popBody.c} }`,
      "int main() {",
      ...ops.map((o) => (o.k === "push" ? `    push(${o.v});` : "    pop();")),
      "    for (int x : a) std::cout << x << ' ';",
      "    std::cout << \"| top = \" << top << std::endl;",
      "    return 0;",
      "}",
    ].join("\n");
  }
  return [
    "public class Main {",
    `    static int[] a = new int[${CAP}];`,
    "    static int top = -1;",
    `    static void push(int x) { ${mut === "postinc" ? "a[top + 1] = x; top++;" : "a[++top] = x;"} }`,
    `    static void pop() { ${mut === "erase" ? "a[top] = 0; top--;" : mut === "peek" ? "" : "top--;"} }`,
    "    public static void main(String[] args) {",
    ...ops.map((o) => (o.k === "push" ? `        push(${o.v});` : "        pop();")),
    "        StringBuilder s = new StringBuilder();",
    "        for (int x : a) s.append(x).append(' ');",
    "        System.out.println(s + \"| top = \" + top);",
    "    }",
    "}",
  ].join("\n");
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];
const WHY: Record<Exclude<Mut, null>, [string, string]> = {
  erase: ["stack-pop-erases", "This clears the slot on pop. A real pop only moves top down; the old value stays in the array until a later push overwrites it."],
  peek: ["stack-pop-is-peek", "This treats pop as peek (top does not move), so later pushes land above values that should have been removed."],
  postinc: ["stack-top-off-by-one", "This is the same as the correct push written differently — kept only to detect equivalent outputs; it never survives as an option."],
};

export const template: Template = {
  id: "tpl-stk-array-trace",
  version: "1",
  nodeIds: ["ds.stack.basics"],
  type: "trace",
  subconcepts: ["stack-top-index", "stack-op-sequence", "stack-push-pop-peek"],
  languages: LANGS,
  seeds: 200,
  generate(seed) {
    const g = makeOps(seed);
    if (!g) return null;
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, g.ops, null);
      lineTags[l] = tagLines(code[l]!, [["a[++top] = x", "stack-top-index"], ["top += 1", "stack-top-index"], ["top -= 1", "stack-top-index"], ["top--", "stack-top-index"], ["pop()", "stack-op-sequence"], ["push(", "stack-push-pop-peek"]]);
    }
    const desc = g.ops.map((o) => (o.k === "push" ? `push(${o.v})` : "pop()")).join(", ");
    // Mutation "fifo-like" alternative: a wrong top convention (top = 0 empty) printed with the same array.
    const mutations = (["erase", "peek"] as const).map((m) => ({ tag: WHY[m][0], whyWrong: WHY[m][1], code: Object.fromEntries(LANGS.map((l) => [l, program(l, g.ops, m)])) }));
    // Third distractor: the correct array but top reported as the element count (top + 1).
    const sizeMut = {
      tag: "stack-top-off-by-one",
      whyWrong: "This reports the number of elements (top + 1). With top = -1 for an empty stack, top is the INDEX of the top element.",
      code: Object.fromEntries(LANGS.map((l) => [l, program(l, g.ops, null).replace("'| top =', top)", "'| top =', top + 1)").replace("printf(\"| top = %d\\n\", top);", "printf(\"| top = %d\\n\", top + 1);").replace("\"| top = \" + top)", "\"| top = \" + (top + 1))")])),
    };
    return {
      params: { ops: g.ops },
      stem: `Capacity ${CAP}, top = -1 when empty. After ${desc}, the program prints the whole array and top. What does it print?`,
      difficulty: g.difficulty,
      watchedVars: ["a", "top"],
      code,
      lineTags,
      mutations: [...mutations, sizeMut],
      explain: (answer) => `push does a[++top] = x; pop only does top-- — the popped value stays in the array until a later push overwrites that slot. Operations: ${desc}. Output: ${answer}`,
    };
  },
};
