/**
 * Trace questions on pointer aliasing in a singly linked list: p points at node s, q = p, then p moves on, q.next
 * skips p's node, and p's node is cut off (p.next = None). The program prints the list, p.v and q.v. Wrong
 * options are executed mutations: q moving along with p, q holding an independent copy of the node, and the two
 * link updates applied in the wrong order.
 */
import { javaProg, programTemplate } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type P = { vals: number[]; s: number };

function program(lang: Lang, p: P, mut: string | null): string {
  const py = lang === "python";
  const none = py ? "None" : "null";
  const end = py ? "" : ";";
  const qInit = mut === "copy" ? (py ? "q = Node(p.v, p.next)" : "Node q = new Node(p.v, p.next);") : (py ? "q = p" : "Node q = p;");
  const ops = [
    ...(mut === "movesTogether" ? [] : [qInit]),
    `p = p.next${end}`,
    ...(mut === "movesTogether" ? [py ? "q = p" : "Node q = p;"] : []),
    ...(mut === "order" ? [`p.next = ${none}${end}`, `q.next = p.next${end}`] : [`q.next = p.next${end}`, `p.next = ${none}${end}`]),
  ];
  if (py) {
    return [
      "class Node:",
      "    def __init__(self, v, nxt=None):",
      "        self.v, self.next = v, nxt",
      "",
      "",
      "head = None",
      `for v in reversed([${p.vals.join(", ")}]):`,
      "    head = Node(v, head)",
      "p = head",
      `for _ in range(${p.s}):`,
      "    p = p.next",
      ...ops,
      "out = []",
      "n = head",
      "while n:",
      "    out.append(str(n.v))",
      "    n = n.next",
      'print(" ".join(out), "|", p.v, q.v)',
    ].join("\n");
  }
  return javaProg([
    `int[] vals = {${p.vals.join(", ")}};`,
    "Node head = null;",
    "for (int i = vals.length - 1; i >= 0; i--) head = new Node(vals[i], head);",
    "Node p = head;",
    `for (int i = 0; i < ${p.s}; i++) p = p.next;`,
    ...ops,
    "StringBuilder sb = new StringBuilder();",
    'for (Node n = head; n != null; n = n.next) sb.append(sb.length() > 0 ? " " : "").append(n.v);',
    'System.out.println(sb + " | " + p.v + " " + q.v);',
  ], "    static class Node { int v; Node next; Node(int v, Node n) { this.v = v; next = n; } }");
}

export const template = programTemplate<P>({
  id: "tpl-ll-alias-unlink",
  nodeIds: ["ds.ll.pointer-tracing"],
  type: "trace",
  subconcepts: ["ll-alias-pointers", "ll-trace-mutations", "ll-print-after-ops"],
  languages: ["java", "python"],
  salt: 1187,
  build(r, difficulty) {
    const n = { easy: 5, medium: 6, hard: 7, exam_plus: 8 }[difficulty];
    const vals = r.shuffle(Array.from({ length: 40 }, (_, i) => i + 10)).slice(0, n);
    return { vals, s: r.int(0, n - 3) };
  },
  program,
  stem: (p) => `The list is ${p.vals.join(" → ")}. p starts at the head and moves ${p.s} step(s); then q = p; p = p.next; q.next = p.next; p.next = None (null in Java). The program prints the list from head, "|", p.v and q.v. What is printed?`,
  watchedVars: ["p", "q"],
  lineTags: [["q = p", "ll-alias-pointers"], ["q.next = p.next", "ll-trace-mutations"]],
  mutations: () => [
    { mut: "movesTogether", tag: "alias-moves-together", whyWrong: "This output moves q along with p. q = p copies the reference at that moment; reassigning p later does not move q." },
    { mut: "copy", tag: "alias-copy-assumed", whyWrong: "This output treats q as a separate copy of the node. q refers to the same node as p did, so q.next = … relinks the real list." },
    { mut: "order", tag: "ll-trace-order", whyWrong: "This output cuts p's node off before relinking q. Each assignment sees the earlier ones: q.next = p.next runs while p.next still points onward." },
  ],
  explain: (p, answer) => `q stays on node ${p.vals[p.s]} while p moves to the next node; q.next = p.next unlinks p's node from the list, and p.next = None detaches it. Output: ${answer}`,
});
