/**
 * Random push/pop sequences on a linked-list stack; prints the popped values, then the list from the top.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "fifo" | "peek" | "lost" | "bottomfirst";
type Op = { k: "push"; v: number } | { k: "pop" };

function makeOps(seed: number): { ops: Op[]; difficulty: Difficulty } | null {
  const r = prng(seed + 99991);
  const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
  const len = { easy: 5, medium: 7, hard: 9, exam_plus: r.int(10, 12) }[difficulty];
  const ops: Op[] = [];
  let size = 0;
  for (let i = 0; i < len; i++) {
    if (size > 0 && r.chance(size > 2 ? 0.5 : 0.3)) { ops.push({ k: "pop" }); size--; }
    else { ops.push({ k: "push", v: r.int(1, 9) * (difficulty === "easy" ? 1 : r.pick([1, 10])) }); size++; }
  }
  if (ops.filter((o) => o.k === "pop").length < 2 || size < 1) return null;
  return { ops, difficulty };
}

function program(lang: Lang, ops: Op[], mut: Mut): string {
  if (lang === "python") {
    const pop = mut === "fifo"
      ? ["def pop():", "    global top", "    if top.next is None:", "        v = top.val", "        top = None", "        return v", "    p = top", "    while p.next.next:", "        p = p.next", "    v = p.next.val", "    p.next = None", "    return v"]
      : mut === "peek" ? ["def pop():", "    return top.val"]
      : ["def pop():", "    global top", "    v = top.val", "    top = top.next", "    return v"];
    return [
      "class Node:",
      "    def __init__(self, val, nxt):",
      "        self.val, self.next = val, nxt",
      "top = None",
      "def push(x):",
      "    global top",
      `    top = Node(x, ${mut === "lost" ? "None" : "top"})`,
      ...pop,
      "popped = []",
      ...ops.map((o) => (o.k === "push" ? `push(${o.v})` : "popped.append(pop())")),
      "rest = []",
      "p = top",
      "while p:",
      "    rest.append(p.val)",
      "    p = p.next",
      mut === "bottomfirst" ? "print(*popped, '|', *rest[::-1])" : "print(*popped, '|', *rest)",
    ].join("\n");
  }
  if (lang === "cpp") {
    const popCpp = mut === "fifo"
      ? ["int pop() {", "    if (!top->next) { int v = top->val; top.reset(); return v; }", "    Node *p = top.get();", "    while (p->next->next) p = p->next.get();", "    int v = p->next->val;", "    p->next.reset();", "    return v;", "}"]
      : mut === "peek" ? ["int pop() { return top->val; }"]
      : ["int pop() {", "    int v = top->val;", "    top = std::move(top->next);", "    return v;", "}"];
    return [
      "#include <iostream>",
      "#include <memory>",
      "#include <vector>",
      "struct Node {",
      "    int val;",
      "    std::unique_ptr<Node> next;",
      "    Node(int v, std::unique_ptr<Node> n) : val(v), next(std::move(n)) {}",
      "};",
      "std::unique_ptr<Node> top;",
      `void push(int x) { top = std::make_unique<Node>(x, ${mut === "lost" ? "nullptr" : "std::move(top)"}); }`,
      ...popCpp,
      "int main() {",
      "    std::vector<int> popped, rest;",
      ...ops.map((o) => (o.k === "push" ? `    push(${o.v});` : "    popped.push_back(pop());")),
      "    for (const Node *p = top.get(); p; p = p->next.get()) rest.push_back(p->val);",
      ...(mut === "bottomfirst" ? ["    rest.assign(rest.rbegin(), rest.rend());"] : []),
      "    for (int x : popped) std::cout << x << ' ';",
      "    std::cout << '|';",
      "    for (int x : rest) std::cout << ' ' << x;",
      "    std::cout << std::endl;",
      "    return 0;",
      "}",
    ].join("\n");
  }
  if (lang === "c") {
    const popC = mut === "fifo"
      ? ["int pop(void) {", "    if (top->next == NULL) { int v = top->val; top = NULL; return v; }", "    struct node *p = top;", "    while (p->next->next != NULL) p = p->next;", "    int v = p->next->val;", "    p->next = NULL;", "    return v;", "}"]
      : mut === "peek" ? ["int pop(void) { return top->val; }"]
      : ["int pop(void) {", "    int v = top->val;", "    top = top->next;", "    return v;", "}"];
    const pushes = ops.filter((o) => o.k === "push").length;
    const nPopped = ops.length - pushes;
    return [
      "#include <stdio.h>",
      "struct node { int val; struct node *next; };",
      `static struct node pool[${pushes}];`,
      "static int used = 0;",
      "static struct node *top = NULL;",
      "void push(int x) {",
      "    struct node *n = &pool[used++];",
      `    n->val = x; n->next = ${mut === "lost" ? "NULL" : "top"};`,
      "    top = n;",
      "}",
      ...popC,
      "int main(void) {",
      `    int popped[${nPopped}], np = 0, rest[${pushes}], nr = 0;`,
      ...ops.map((o) => (o.k === "push" ? `    push(${o.v});` : "    popped[np++] = pop();")),
      "    for (struct node *p = top; p != NULL; p = p->next) rest[nr++] = p->val;",
      ...(mut === "bottomfirst" ? ["    for (int i = 0; i < nr / 2; i++) { int t = rest[i]; rest[i] = rest[nr - 1 - i]; rest[nr - 1 - i] = t; }"] : []),
      "    for (int i = 0; i < np; i++) printf(\"%d \", popped[i]);",
      "    printf(\"|\");",
      "    for (int i = 0; i < nr; i++) printf(\" %d\", rest[i]);",
      "    printf(\"\\n\");",
      "    return 0;",
      "}",
    ].join("\n");
  }
  const pop = mut === "fifo"
    ? ["    static int pop() {", "        if (top.next == null) { int v = top.val; top = null; return v; }", "        Node p = top;", "        while (p.next.next != null) p = p.next;", "        int v = p.next.val;", "        p.next = null;", "        return v;", "    }"]
    : mut === "peek" ? ["    static int pop() { return top.val; }"]
    : ["    static int pop() {", "        int v = top.val;", "        top = top.next;", "        return v;", "    }"];
  return [
    "import java.util.*;",
    "public class Main {",
    "    static class Node { int val; Node next; Node(int v, Node n) { val = v; next = n; } }",
    "    static Node top = null;",
    `    static void push(int x) { top = new Node(x, ${mut === "lost" ? "null" : "top"}); }`,
    ...pop,
    "    public static void main(String[] args) {",
    "        List<Integer> popped = new ArrayList<>(), rest = new ArrayList<>();",
    ...ops.map((o) => (o.k === "push" ? `        push(${o.v});` : "        popped.add(pop());")),
    "        for (Node p = top; p != null; p = p.next) rest.add(p.val);",
    ...(mut === "bottomfirst" ? ["        Collections.reverse(rest);"] : []),
    "        StringBuilder s = new StringBuilder();",
    "        for (int x : popped) s.append(x).append(' ');",
    "        s.append('|');",
    "        for (int x : rest) s.append(' ').append(x);",
    "        System.out.println(s);",
    "    }",
    "}",
  ].join("\n");
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];
const WHY: Record<Exclude<Mut, null>, [string, string]> = {
  fifo: ["stack-fifo-confusion", "This removes the OLDEST node (the tail), which is queue behaviour. A linked stack pops the head — the most recent push."],
  peek: ["stack-pop-is-peek", "This returns the head's value without moving top, so nothing is ever removed."],
  lost: ["ll-lost-node", "This creates each node with next = null instead of linking it to the old top, so every push throws away the rest of the stack."],
  bottomfirst: ["stack-print-order", "The walk starts at the head (the top) and follows next pointers, so the list is printed top first, not bottom first."],
};

export const template: Template = {
  id: "tpl-stk-ll-ops",
  version: "1",
  nodeIds: ["ds.stack.linked"],
  type: "output",
  subconcepts: ["stack-ll-push-head", "stack-ll-pop-head"],
  languages: LANGS,
  seeds: 160,
  generate(seed) {
    const g = makeOps(seed);
    if (!g) return null;
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, g.ops, null);
      lineTags[l] = tagLines(code[l]!, [["top = Node(x, top)", "stack-ll-push-head"], ["new Node(x, top)", "stack-ll-push-head"], ["make_unique<Node>(x, std::move(top))", "stack-ll-push-head"], ["n->next = top", "stack-ll-push-head"], ["top = top.next", "stack-ll-pop-head"], ["top = std::move(top->next)", "stack-ll-pop-head"], ["top = top->next", "stack-ll-pop-head"], ["p = p.next", "stack-ll-pop-head"], ["p.next)", "stack-ll-pop-head"]]);
    }
    const desc = g.ops.map((o) => (o.k === "push" ? `push(${o.v})` : "pop")).join(", ");
    return {
      params: { ops: g.ops },
      stem: "The linked stack starts empty. The program prints the popped values, then '|', then the list from the top. What does it print?",
      difficulty: g.difficulty,
      watchedVars: ["top", "popped", "rest"],
      code,
      lineTags,
      mutations: (Object.keys(WHY) as Exclude<Mut, null>[]).map((m) => ({ tag: WHY[m][0], whyWrong: WHY[m][1], code: Object.fromEntries(LANGS.map((l) => [l, program(l, g.ops, m)])) })),
      explain: (answer) => `Operations: ${desc}. push puts a new node in front (next = old top); pop takes the head's value and moves top to the next node. Walking from the head lists the stack top first. Output: ${answer}`,
    };
  },
};
