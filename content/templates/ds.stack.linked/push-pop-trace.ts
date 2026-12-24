/**
 * Trace questions on a linked-list stack (push inserts a new head node, pop removes the head): a sequence of
 * pushes and pops, printing each popped value and then the stack from top to bottom. Wrong options are executed
 * mutations: pops taken from the oldest node (FIFO), pop that returns the top without removing it, and the final
 * stack printed bottom to top.
 */
import { javaProg, programTemplate } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type P = { ops: (number | "pop")[] };

function program(lang: Lang, p: P, mut: string | null): string {
  const py = lang === "python";
  if (py) {
    return [
      "class Node:",
      "    def __init__(self, v, nxt=None):",
      "        self.v, self.next = v, nxt",
      "",
      "",
      "top = None",
      "popped = []",
      "",
      "",
      "def push(v):",
      "    global top",
      "    top = Node(v, top)",
      "",
      "",
      "def pop():",
      "    global top",
      ...(mut === "fifo"
        ? ["    if top.next is None:", "        v, top = top.v, None", "        return v", "    n = top", "    while n.next.next:", "        n = n.next", "    v = n.next.v", "    n.next = None", "    return v"]
        : mut === "peek" ? ["    return top.v"] : ["    v = top.v", "    top = top.next", "    return v"]),
      "",
      "",
      ...p.ops.map((o) => (o === "pop" ? "popped.append(pop())" : `push(${o})`)),
      "rest = []",
      "n = top",
      "while n:",
      "    rest.append(n.v)",
      "    n = n.next",
      mut === "bottomUp" ? "rest.reverse()" : "pass",
      'print(" ".join(map(str, popped)), "|", " ".join(map(str, rest)))',
    ].join("\n");
  }
  const popBody = mut === "fifo"
    ? "        if (top.next == null) { int v = top.v; top = null; return v; } Node n = top; while (n.next.next != null) n = n.next; int v = n.next.v; n.next = null; return v;"
    : mut === "peek" ? "        return top.v;" : "        int v = top.v; top = top.next; return v;";
  const extra = [
    "    static class Node { int v; Node next; Node(int v, Node n) { this.v = v; next = n; } }",
    "    static Node top = null;",
    "    static void push(int v) { top = new Node(v, top); }",
    "    static int pop() {",
    popBody,
    "    }",
  ].join("\n");
  return javaProg([
    "StringBuilder popped = new StringBuilder();",
    ...p.ops.map((o) => (o === "pop" ? 'popped.append(popped.length() > 0 ? " " : "").append(pop());' : `push(${o});`)),
    "java.util.List<Integer> rest = new java.util.ArrayList<>();",
    "for (Node n = top; n != null; n = n.next) rest.add(n.v);",
    ...(mut === "bottomUp" ? ["java.util.Collections.reverse(rest);"] : []),
    "StringBuilder r = new StringBuilder();",
    'for (int x : rest) r.append(r.length() > 0 ? " " : "").append(x);',
    'System.out.println(popped + " | " + r);',
  ], extra);
}

export const template = programTemplate<P>({
  id: "tpl-linked-stack-trace",
  nodeIds: ["ds.stack.linked"],
  type: "trace",
  subconcepts: ["stack-ll-push-head", "stack-ll-pop-head"],
  languages: ["java", "python"],
  salt: 8447,
  build(r, difficulty) {
    const n = { easy: 6, medium: 7, hard: 8, exam_plus: 9 }[difficulty];
    const vals = r.shuffle(Array.from({ length: 50 }, (_, i) => i + 1));
    const ops: (number | "pop")[] = [];
    let size = 0, vi = 0;
    for (let i = 0; i < n; i++) {
      if (size >= 2 && r.chance(0.4)) { ops.push("pop"); size--; } else { ops.push(vals[vi++]); size++; }
    }
    if (!ops.includes("pop") || size < 2) return null;
    return { ops };
  },
  program,
  stem: (p) => `A stack is a linked list: push(v) makes a new head node and pop() removes and returns the head. The operations are ${p.ops.map((o) => (o === "pop" ? "pop()" : `push(${o})`)).join(", ")}. The program prints the popped values, "|", then the remaining stack from top to bottom. What is printed?`,
  watchedVars: ["top"],
  lineTags: [["Node(v, top)", "stack-ll-push-head"], ["top = top.next", "stack-ll-pop-head"]],
  mutations: () => [
    { mut: "fifo", tag: "stack-fifo-confusion", whyWrong: "This output pops the OLDEST element, like a queue. A stack pops the most recently pushed node, which is the head." },
    { mut: "peek", tag: "stack-pop-is-peek", whyWrong: "This output returns the top without removing it. pop() also moves top to the next node." },
    { mut: "bottomUp", tag: "stack-print-order", whyWrong: "This output lists the remaining stack from the bottom. Walking from top follows the links from the newest node down." },
  ],
  explain: (_p, answer) => `Push and pop both work at the head, so the last value pushed is the first popped (LIFO); walking from top lists the stack newest first. Output: ${answer}`,
});
