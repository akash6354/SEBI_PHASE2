/**
 * Trace questions on singly linked list edits: delete every node holding v (the head and back-to-back copies
 * included; p stays put after an unlink), then insert x at 0-based position k. The program prints the list. Wrong
 * options are executed mutations: the head never checked, p advanced after an unlink (a second copy in a row
 * survives), and the insert walking one node too far.
 */
import { javaProg, programTemplate } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type P = { vals: number[]; v: number; x: number; k: number };

function program(lang: Lang, p: P, mut: string | null): string {
  const steps = mut === "offByOne" ? "k" : "k - 1";
  if (lang === "python") {
    return [
      "class Node:",
      "    def __init__(self, v, nxt=None):",
      "        self.v, self.next = v, nxt",
      "",
      "",
      "head = None",
      `for val in reversed([${p.vals.join(", ")}]):`,
      "    head = Node(val, head)",
      `v, x, k = ${p.v}, ${p.x}, ${p.k}`,
      ...(mut === "headSkipped" ? [] : ["while head and head.v == v:", "    head = head.next"]),
      "p = head",
      "while p and p.next:",
      "    if p.next.v == v:",
      "        p.next = p.next.next",
      ...(mut === "advanceAfter" ? ["        p = p.next"] : []),
      "    else:",
      "        p = p.next",
      "if k == 0:",
      "    head = Node(x, head)",
      "else:",
      "    p = head",
      `    for _ in range(${steps}):`,
      "        p = p.next",
      "    p.next = Node(x, p.next)",
      "out = []",
      "while head:",
      "    out.append(str(head.v))",
      "    head = head.next",
      'print(" ".join(out))',
    ].join("\n");
  }
  return javaProg([
    `int[] vals = {${p.vals.join(", ")}};`,
    "Node head = null;",
    "for (int i = vals.length - 1; i >= 0; i--) head = new Node(vals[i], head);",
    `int v = ${p.v}, x = ${p.x}, k = ${p.k};`,
    ...(mut === "headSkipped" ? [] : ["while (head != null && head.v == v) head = head.next;"]),
    "Node p = head;",
    "while (p != null && p.next != null) {",
    `    if (p.next.v == v) { p.next = p.next.next;${mut === "advanceAfter" ? " p = p.next;" : ""} }`,
    "    else p = p.next;",
    "}",
    "if (k == 0) head = new Node(x, head);",
    `else { p = head; for (int i = 0; i < ${steps}; i++) p = p.next; p.next = new Node(x, p.next); }`,
    "StringBuilder sb = new StringBuilder();",
    'for (Node n = head; n != null; n = n.next) sb.append(sb.length() > 0 ? " " : "").append(n.v);',
    "System.out.println(sb);",
  ], "    static class Node { int v; Node next; Node(int v, Node n) { this.v = v; next = n; } }");
}

export const template = programTemplate<P>({
  id: "tpl-ll-delete-all-insert",
  nodeIds: ["ds.ll.singly"],
  type: "trace",
  subconcepts: ["ll-delete-node", "ll-insert-position", "ll-traversal-null-check"],
  languages: ["java", "python"],
  salt: 2459,
  build(r, difficulty) {
    const n = { easy: 6, medium: 7, hard: 8, exam_plus: 9 }[difficulty];
    const v = r.int(1, 9);
    const others = r.shuffle([10, 11, 12, 13, 14, 15, 16, 17, 18, 19]).slice(0, n - 3);
    const at = r.int(1, others.length - 1);
    const vals = [v, ...others.slice(0, at), v, v, ...others.slice(at)];
    const remaining = vals.filter((y) => y !== v).length;
    const k = r.int(1, remaining - 2);
    return { vals, v, x: r.int(50, 99), k };
  },
  program,
  stem: (p) => `The list is ${p.vals.join(" → ")}. Every node holding ${p.v} is deleted (checking the head first, then unlinking p.next without moving p when it matches). Then ${p.x} is inserted at position ${p.k} (0-based) by walking ${p.k} − 1 steps from the head. What does the program print?`,
  watchedVars: ["head", "p"],
  lineTags: [["p.next = p.next.next", "ll-delete-node"], ["Node(x, p.next)", "ll-insert-position"], ["p and p.next", "ll-traversal-null-check"], ["p != null && p.next != null", "ll-traversal-null-check"]],
  mutations: (p) => [
    { mut: "headSkipped", tag: "ll-head-not-updated", whyWrong: `This output never checks the head. The loop only looks at p.next, so the first node (${p.v}) must be removed by moving head.` },
    { mut: "advanceAfter", tag: "ll-consecutive-delete-missed", whyWrong: "This output moves p on after unlinking, so the second of two adjacent copies is skipped. After p.next = p.next.next, check the new p.next before moving." },
    { mut: "offByOne", tag: "ll-position-off-by-one", whyWrong: `This output walks ${p.k} steps, inserting one position too late. To insert AT position ${p.k}, stop on the node before it (${p.k} − 1 steps).` },
  ],
  explain: (p, answer) => `First advance head past leading ${p.v}s, then unlink every later ${p.v} without moving p. Inserting at position ${p.k} links the new node after the node at position ${p.k} − 1. Output: ${answer}`,
});
