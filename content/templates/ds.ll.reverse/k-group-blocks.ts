/**
 * Trace questions on reversing a linked list in groups of k (a final group shorter than k is left as it is). The
 * program prints the list after the operation. Wrong options are executed mutations: the whole list reversed,
 * only the first group reversed, and the short final group reversed too.
 */
import { javaProg, programTemplate } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type P = { vals: number[]; k: number };

function program(lang: Lang, p: P, mut: string | null): string {
  const kArg = mut === "whole" ? String(p.vals.length) : String(p.k);
  if (lang === "python") {
    return [
      "class Node:",
      "    def __init__(self, v, nxt=None):",
      "        self.v, self.next = v, nxt",
      "",
      "",
      "def rev_k(head, k):",
      "    node, cnt = head, 0",
      "    while node and cnt < k:",
      "        node, cnt = node.next, cnt + 1",
      ...(mut === "leftover" ? ["    if cnt == 0:", "        return head", "    k = cnt"] : ["    if cnt < k:", "        return head"]),
      `    prev, cur = ${mut === "restSkipped" ? "node" : "rev_k(node, k)"}, head`,
      "    for _ in range(k):",
      "        nxt = cur.next",
      "        cur.next = prev",
      "        prev, cur = cur, nxt",
      "    return prev",
      "",
      "",
      "head = None",
      `for v in reversed([${p.vals.join(", ")}]):`,
      "    head = Node(v, head)",
      `head = rev_k(head, ${kArg})`,
      "out = []",
      "while head:",
      "    out.append(str(head.v))",
      "    head = head.next",
      'print(" ".join(out))',
    ].join("\n");
  }
  const extra = [
    "    static class Node { int v; Node next; Node(int v, Node n) { this.v = v; next = n; } }",
    "    static Node revK(Node head, int k) {",
    "        Node node = head;",
    "        int cnt = 0;",
    "        while (node != null && cnt < k) { node = node.next; cnt++; }",
    ...(mut === "leftover" ? ["        if (cnt == 0) return head;", "        k = cnt;"] : ["        if (cnt < k) return head;"]),
    `        Node prev = ${mut === "restSkipped" ? "node" : "revK(node, k)"}, cur = head;`,
    "        for (int i = 0; i < k; i++) { Node nxt = cur.next; cur.next = prev; prev = cur; cur = nxt; }",
    "        return prev;",
    "    }",
  ].join("\n");
  return javaProg([
    `int[] vals = {${p.vals.join(", ")}};`,
    "Node head = null;",
    "for (int i = vals.length - 1; i >= 0; i--) head = new Node(vals[i], head);",
    `head = revK(head, ${kArg});`,
    "StringBuilder sb = new StringBuilder();",
    'for (Node n = head; n != null; n = n.next) sb.append(sb.length() > 0 ? " " : "").append(n.v);',
    "System.out.println(sb);",
  ], extra);
}

export const template = programTemplate<P>({
  id: "tpl-ll-reverse-k-group",
  nodeIds: ["ds.ll.reverse"],
  type: "trace",
  subconcepts: ["ll-reverse-k-group", "ll-reverse-recursive"],
  languages: ["java", "python"],
  salt: 7703,
  build(r, difficulty) {
    const n = { easy: 5, medium: 7, hard: 8, exam_plus: 10 }[difficulty];
    const k = r.int(2, 3);
    if (n % k === 0 || n % k === 1) return null;
    const vals = r.shuffle(Array.from({ length: 30 }, (_, i) => i + 1)).slice(0, n);
    return { vals, k };
  },
  program,
  stem: (p) => `The list ${p.vals.join(" → ")} is reversed in groups of ${p.k}: each full block of ${p.k} nodes is reversed in place and the blocks stay in order; a final block shorter than ${p.k} is left unchanged. What does the program print?`,
  watchedVars: ["prev", "cur", "cnt"],
  lineTags: [["cnt < k", "ll-reverse-k-group"], ["rev_k(node, k)", "ll-reverse-recursive"], ["revK(node, k)", "ll-reverse-recursive"]],
  mutations: () => [
    { mut: "whole", tag: "ll-k-group-as-full", whyWrong: "This output reverses the whole list. Each block of k is reversed separately and the blocks keep their order." },
    { mut: "restSkipped", tag: "ll-k-group-rest-skipped", whyWrong: "This output reverses only the first block and links the rest unchanged. The recursive call processes every remaining group." },
    { mut: "leftover", tag: "ll-reverse-k-leftover", whyWrong: "This output also reverses the final short block. A group with fewer than k nodes is left as it is." },
  ],
  explain: (p, answer) => `Count k nodes; if there are fewer, return the rest unchanged. Otherwise reverse those ${p.k}, attaching the reversed remainder (from the recursive call) after them. Output: ${answer}`,
});
