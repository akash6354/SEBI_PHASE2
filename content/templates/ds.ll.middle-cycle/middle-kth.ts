/**
 * Trace questions on slow/fast pointers: the middle of an odd-length and an even-length list (while fast and
 * fast.next: slow ends on the SECOND middle), and the k-th node from the end with a lead of exactly k steps. Wrong
 * options are executed mutations: the first middle for even length, a fast pointer that moves one step, and a
 * lead of k − 1 steps.
 */
import { javaProg, programTemplate } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type P = { odd: number[]; even: number[]; k: number };

function program(lang: Lang, p: P, mut: string | null): string {
  const lead = mut === "leadShort" ? "k - 1" : "k";
  if (lang === "python") {
    const cond = mut === "firstMiddle" ? "fast.next and fast.next.next" : "fast and fast.next";
    const step = mut === "oneStep" ? "fast.next" : "fast.next.next";
    return [
      "class Node:",
      "    def __init__(self, v, nxt=None):",
      "        self.v, self.next = v, nxt",
      "",
      "",
      "def build(vals):",
      "    head = None",
      "    for v in reversed(vals):",
      "        head = Node(v, head)",
      "    return head",
      "",
      "",
      "def middle(head):",
      "    slow = fast = head",
      `    while ${cond}:`,
      `        slow, fast = slow.next, ${step}`,
      "    return slow.v",
      "",
      "",
      "def kth_from_end(head, k):",
      "    lead = trail = head",
      `    for _ in range(${lead}):`,
      "        lead = lead.next",
      "    while lead:",
      "        lead, trail = lead.next, trail.next",
      "    return trail.v",
      "",
      "",
      `a, b = build([${p.odd.join(", ")}]), build([${p.even.join(", ")}])`,
      `print(middle(a), middle(b), kth_from_end(b, ${p.k}))`,
    ].join("\n");
  }
  const cond = mut === "firstMiddle" ? "fast.next != null && fast.next.next != null" : "fast != null && fast.next != null";
  const step = mut === "oneStep" ? "fast.next" : "fast.next.next";
  const extra = [
    "    static class Node { int v; Node next; Node(int v, Node n) { this.v = v; next = n; } }",
    "    static Node build(int[] vals) { Node h = null; for (int i = vals.length - 1; i >= 0; i--) h = new Node(vals[i], h); return h; }",
    `    static int middle(Node head) { Node slow = head, fast = head; while (${cond}) { slow = slow.next; fast = ${step}; } return slow.v; }`,
    `    static int kthFromEnd(Node head, int k) { Node lead = head, trail = head; for (int i = 0; i < ${lead}; i++) lead = lead.next; while (lead != null) { lead = lead.next; trail = trail.next; } return trail.v; }`,
  ].join("\n");
  return javaProg([
    `Node a = build(new int[] {${p.odd.join(", ")}}), b = build(new int[] {${p.even.join(", ")}});`,
    `System.out.println(middle(a) + " " + middle(b) + " " + kthFromEnd(b, ${p.k}));`,
  ], extra);
}

export const template = programTemplate<P>({
  id: "tpl-ll-middle-kth",
  nodeIds: ["ds.ll.middle-cycle"],
  type: "trace",
  subconcepts: ["slow-fast-pointers", "find-middle", "nth-from-end"],
  languages: ["java", "python"],
  salt: 3517,
  build(r, difficulty) {
    const n = { easy: 5, medium: 7, hard: 9, exam_plus: 11 }[difficulty];
    const vals = r.shuffle(Array.from({ length: 60 }, (_, i) => i + 1));
    const odd = vals.slice(0, n);
    const even = vals.slice(n, n + n + 1);
    const k = r.int(2, Math.min(5, even.length - 1));
    return { odd, even, k };
  },
  program,
  stem: (p) => `List a is ${p.odd.join(" → ")} and list b is ${p.even.join(" → ")}. middle() moves slow one step and fast two steps while fast and fast.next exist; kth_from_end() moves a lead pointer ${p.k} steps ahead, then moves both until lead falls off. The program prints middle(a), middle(b) and kth_from_end(b, ${p.k}). What is printed?`,
  watchedVars: ["slow", "fast", "lead", "trail"],
  lineTags: [["fast.next.next", "slow-fast-pointers"], ["return slow.v", "find-middle"], ["lead = lead.next", "nth-from-end"]],
  mutations: (p) => [
    { mut: "firstMiddle", tag: "middle-even-choice", whyWrong: `This output returns the FIRST middle of the even list. With the test fast and fast.next, slow stops on the second middle (index ${p.even.length / 2}).` },
    { mut: "oneStep", tag: "slow-fast-speed-confused", whyWrong: "This output moves fast one step at a time, so slow just walks to the end. fast moves two steps per iteration." },
    { mut: "leadShort", tag: "nth-from-end-off-by-one", whyWrong: `This output gives the lead only ${p.k} − 1 steps, landing one node too far right. The gap between lead and trail must be exactly ${p.k}.` },
  ],
  explain: (p, answer) => `When fast falls off, slow has moved half as far: the middle (the second of two for even length). A lead exactly ${p.k} ahead leaves trail ${p.k} nodes from the end. Output: ${answer}`,
});
