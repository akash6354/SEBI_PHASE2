import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Op = { k: "push"; v: number } | { k: "pop" } | { k: "dbl" };
type Mut = null | "fifo" | "peek" | "size";

function makeOps(seed: number): { ops: Op[]; difficulty: Difficulty } | null {
  const r = prng(seed);
  const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
  const len = { easy: r.int(4, 5), medium: r.int(6, 8), hard: r.int(8, 10), exam_plus: r.int(10, 12) }[difficulty];
  const ops: Op[] = [];
  let size = 0;
  for (let i = 0; i < len; i++) {
    const canPop = size > 0;
    const wantDbl = (difficulty === "hard" || difficulty === "exam_plus") && size > 0 && r.chance(0.2);
    if (wantDbl) { ops.push({ k: "dbl" }); continue; }
    if (canPop && r.chance(size > 2 ? 0.55 : 0.35)) { ops.push({ k: "pop" }); size--; }
    else { ops.push({ k: "push", v: r.int(1, 9) }); size++; }
  }
  if (!ops.some((o) => o.k === "pop") || ops.filter((o) => o.k === "pop").length < 2) return null;
  return { ops, difficulty };
}

function program(lang: Lang, ops: Op[], mut: Mut): string {
  const popBody = {
    c: mut === "fifo" ? "return a[bottom++];" : mut === "peek" ? "return a[top];" : "return a[top--];",
    java: mut === "fifo" ? "return a[bottom++];" : mut === "peek" ? "return a[top];" : "return a[top--];",
  };
  const finalTop = mut === "size" ? "top + 1" : "top";
  if (lang === "python") {
    const pop = mut === "fifo" ? ["    global bottom", "    bottom += 1", "    return a[bottom - 1]"]
      : mut === "peek" ? ["    return a[top]"]
      : ["    global top", "    top -= 1", "    return a[top + 1]"];
    const body = ops.map((o) => (o.k === "push" ? `push(${o.v})` : o.k === "pop" ? `print(pop(), end=" ")` : "push(pop() * 2)"));
    return [
      "a = [0] * 20",
      "top = -1",
      ...(mut === "fifo" ? ["bottom = 0"] : []),
      "def push(x):",
      "    global top",
      "    top += 1",
      "    a[top] = x",
      "def pop():",
      ...pop,
      ...body,
      "print()",
      `print("top =", ${finalTop})`,
    ].join("\n");
  }
  if (lang === "java") {
    const body = ops.map((o) => (o.k === "push" ? `        push(${o.v});` : o.k === "pop" ? `        System.out.print(pop() + " ");` : "        push(pop() * 2);"));
    return [
      "public class Main {",
      "    static int[] a = new int[20];",
      `    static int top = -1${mut === "fifo" ? ", bottom = 0" : ""};`,
      "    static void push(int x) { a[++top] = x; }",
      `    static int pop() { ${popBody.java} }`,
      "    public static void main(String[] args) {",
      ...body,
      "        System.out.println();",
      `        System.out.println("top = " + (${finalTop}));`,
      "    }",
      "}",
    ].join("\n");
  }
  if (lang === "cpp") {
    const body = ops.map((o) => (o.k === "push" ? `    push(${o.v});` : o.k === "pop" ? `    std::cout << pop() << " ";` : "    push(pop() * 2);"));
    return [
      "#include <iostream>",
      "int a[20];",
      `int top = -1${mut === "fifo" ? ", bottom = 0" : ""};`,
      "void push(int x) { a[++top] = x; }",
      `int pop() { ${popBody.c} }`,
      "int main() {",
      ...body,
      "    std::cout << std::endl;",
      `    std::cout << "top = " << (${finalTop}) << std::endl;`,
      "    return 0;",
      "}",
    ].join("\n");
  }
  const body = ops.map((o) => (o.k === "push" ? `    push(${o.v});` : o.k === "pop" ? `    printf("%d ", pop());` : "    push(pop() * 2);"));
  return [
    "#include <stdio.h>",
    "int a[20];",
    `int top = -1${mut === "fifo" ? ", bottom = 0" : ""};`,
    "void push(int x) { a[++top] = x; }",
    `int pop(void) { ${popBody.c} }`,
    "int main(void) {",
    ...body,
    "    printf(\"\\n\");",
    `    printf("top = %d\\n", ${finalTop});`,
    "    return 0;",
    "}",
  ].join("\n");
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-stk-ops-output",
  version: "1",
  nodeIds: ["ds.stack.basics"],
  type: "output",
  subconcepts: ["stack-lifo", "stack-push-pop-peek", "stack-op-sequence"],
  languages: LANGS,
  seeds: 160,
  generate(seed) {
    const g = makeOps(seed);
    if (!g) return null;
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, g.ops, null);
      lineTags[l] = tagLines(code[l]!, [["a[++top] = x", "stack-top-index"], ["top += 1", "stack-top-index"], ["return a[top--]", "stack-top-index"], ["top -= 1", "stack-top-index"], ["pop()", "stack-lifo"], ["top =", "stack-push-pop-peek"]]);
    }
    const desc = g.ops.map((o) => (o.k === "push" ? `push(${o.v})` : o.k === "pop" ? "pop (printed)" : "push(pop() * 2)")).join(", ");
    return {
      params: { ops: g.ops },
      stem: "The stack starts empty (top = -1). Each popped value is printed. What is the output?",
      difficulty: g.difficulty,
      watchedVars: ["top", "a"],
      code,
      lineTags,
      mutations: [
        { tag: "stack-fifo-confusion", whyWrong: "This output treats the stack as a queue (taking the oldest element first). pop() always takes the most recently pushed element.", code: Object.fromEntries(LANGS.map((l) => [l, program(l, g.ops, "fifo")])) },
        { tag: "stack-pop-is-peek", whyWrong: "This output assumes pop() leaves the element on the stack. pop() also moves top down, so the next pop sees the element below.", code: Object.fromEntries(LANGS.map((l) => [l, program(l, g.ops, "peek")])) },
        { tag: "stack-top-off-by-one", whyWrong: "This prints the number of elements (top + 1). With top = -1 for an empty stack, top is the INDEX of the top element.", code: Object.fromEntries(LANGS.map((l) => [l, program(l, g.ops, "size")])) },
      ],
      explain: (answer) => `Operations in order: ${desc}. Each pop returns the current top and moves top down by one; push(pop() * 2) replaces the top with its double. Output:\n${answer}`,
    };
  },
};
