/**
 * Trace questions on a circular doubly linked list: one node is deleted by fixing both its neighbours' links, then
 * the list is walked once forward (next) and once backward (prev) from a start node, stopping when the walk
 * returns to the start. Wrong options are executed mutations: only next updated on delete (the backward walk still
 * meets the deleted node), the backward walk following next, and the start printed twice.
 */
import { javaProg, programTemplate } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type P = { vals: number[]; del: number; start: number };

function program(lang: Lang, p: P, mut: string | null): string {
  const back = mut === "backSame" ? "next" : "prev";
  if (lang === "python") {
    return [
      "class Node:",
      "    def __init__(self, v):",
      "        self.v, self.prev, self.next = v, None, None",
      "",
      "",
      `nodes = [Node(v) for v in [${p.vals.join(", ")}]]`,
      "n = len(nodes)",
      "for i in range(n):",
      "    nodes[i].next = nodes[(i + 1) % n]",
      "    nodes[i].prev = nodes[(i - 1) % n]",
      `d = nodes[${p.del}]`,
      "d.prev.next = d.next",
      ...(mut === "prevMissing" ? [] : ["d.next.prev = d.prev"]),
      `s = nodes[${p.start}]`,
      "",
      "",
      "def walk(start, step):",
      "    out = [str(start.v)]",
      "    cur = getattr(start, step)",
      "    while cur is not start:",
      "        out.append(str(cur.v))",
      "        cur = getattr(cur, step)",
      ...(mut === "startTwice" ? ["    out.append(str(start.v))"] : []),
      '    return " ".join(out)',
      "",
      "",
      `print(walk(s, "next"), "|", walk(s, "${back}"))`,
    ].join("\n");
  }
  const extra = [
    "    static class Node { int v; Node prev, next; Node(int v) { this.v = v; } }",
    "    static String walk(Node start, boolean fwd) {",
    "        StringBuilder sb = new StringBuilder().append(start.v);",
    "        Node cur = fwd ? start.next : start." + back + ";",
    "        while (cur != start) { sb.append(\" \").append(cur.v); cur = fwd ? cur.next : cur." + back + "; }",
    ...(mut === "startTwice" ? ['        sb.append(" ").append(start.v);'] : []),
    "        return sb.toString();",
    "    }",
  ].join("\n");
  return javaProg([
    `int[] vals = {${p.vals.join(", ")}};`,
    "int n = vals.length;",
    "Node[] nodes = new Node[n];",
    "for (int i = 0; i < n; i++) nodes[i] = new Node(vals[i]);",
    "for (int i = 0; i < n; i++) { nodes[i].next = nodes[(i + 1) % n]; nodes[i].prev = nodes[(i - 1 + n) % n]; }",
    `Node d = nodes[${p.del}];`,
    "d.prev.next = d.next;",
    ...(mut === "prevMissing" ? [] : ["d.next.prev = d.prev;"]),
    `Node s = nodes[${p.start}];`,
    'System.out.println(walk(s, true) + " | " + walk(s, false));',
  ], extra);
}

export const template = programTemplate<P>({
  id: "tpl-cdll-delete-walk",
  nodeIds: ["ds.ll.doubly-circular"],
  type: "trace",
  subconcepts: ["dll-delete", "dll-prev-next-update", "circular-traversal-stop"],
  languages: ["java", "python"],
  salt: 6863,
  build(r, difficulty) {
    const n = { easy: 4, medium: 5, hard: 6, exam_plus: 7 }[difficulty];
    const vals = r.shuffle(Array.from({ length: 50 }, (_, i) => i + 10)).slice(0, n);
    const del = r.int(0, n - 1);
    let start = r.int(0, n - 1);
    if (start === del || (start + 1) % n === del) start = (del + 2) % n;
    return { vals, del, start };
  },
  program,
  stem: (p) => `A circular doubly linked list holds ${p.vals.join(" ⇄ ")} (the last links back to the first). Node ${p.vals[p.del]} is deleted with d.prev.next = d.next and d.next.prev = d.prev. Starting at ${p.vals[p.start]}, the program walks forward along next and then backward along prev, each until it is back at the start, and prints both walks. What is printed?`,
  watchedVars: ["cur"],
  lineTags: [["d.next.prev = d.prev", "dll-prev-next-update"], ["d.prev.next = d.next", "dll-delete"], ["is not start", "circular-traversal-stop"], ["cur != start", "circular-traversal-stop"]],
  mutations: (p) => [
    { mut: "prevMissing", tag: "dll-prev-missing", whyWrong: `This output fixes only next on delete. The node after ${p.vals[p.del]} still points back at it through prev, so the backward walk visits the deleted node.` },
    { mut: "backSame", tag: "dll-backward-same", whyWrong: "This output follows next in the backward walk too. Walking along prev visits the nodes in the reverse order." },
    { mut: "startTwice", tag: "circular-stop-wrong", whyWrong: "This output prints the start node again when the walk returns to it. A circular walk stops as soon as it is back at the start." },
  ],
  explain: (p, answer) => `Deleting a node in a doubly linked list needs both neighbours updated. A circular walk has no null: it stops when it reaches the start node again. Output: ${answer}`,
});
