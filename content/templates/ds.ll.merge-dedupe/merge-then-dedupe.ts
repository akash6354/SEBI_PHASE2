/**
 * Trace questions on merging two sorted linked lists with a dummy head and then removing duplicates from the
 * sorted result (keep one copy of each value; stay on p after unlinking). The program prints the merged list and
 * the de-duplicated list. Wrong options are executed mutations: only list a's leftovers attached, p advanced after
 * an unlink (runs of three survive), and every copy of a repeated value removed.
 */
import { programTemplate } from "@/lib/templates/kit";

type P = { a: number[]; b: number[] };

function program(_lang: string, p: P, mut: string | null): string {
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
    "def show(h):",
    "    out = []",
    "    while h:",
    "        out.append(str(h.v))",
    "        h = h.next",
    '    return " ".join(out)',
    "",
    "",
    "def merge(x, y):",
    "    dummy = tail = Node(0)",
    "    while x and y:",
    "        if x.v <= y.v:",
    "            tail.next, x = x, x.next",
    "        else:",
    "            tail.next, y = y, y.next",
    "        tail = tail.next",
    mut === "remainderLost" ? "    tail.next = x" : "    tail.next = x if x else y",
    "    return dummy.next",
    "",
    "",
    "def dedupe(h):",
    ...(mut === "removeAll"
      ? ["    vals = []", "    while h:", "        vals.append(h.v)", "        h = h.next", "    return build([v for v in vals if vals.count(v) == 1])"]
      : [
        "    p = h",
        "    while p and p.next:",
        "        if p.next.v == p.v:",
        "            p.next = p.next.next",
        ...(mut === "advanceAfter" ? ["            p = p.next"] : []),
        "        else:",
        "            p = p.next",
        "    return h",
      ]),
    "",
    "",
    `m = merge(build([${p.a.join(", ")}]), build([${p.b.join(", ")}]))`,
    "first = show(m)",
    'print(first, "|", show(dedupe(m)))',
  ].join("\n");
}

export const template = programTemplate<P>({
  id: "tpl-ll-merge-then-dedupe",
  nodeIds: ["ds.ll.merge-dedupe"],
  type: "trace",
  subconcepts: ["merge-sorted-lists", "dummy-head", "remove-duplicates-sorted"],
  languages: ["python"],
  salt: 5309,
  build(r, difficulty) {
    const n = { easy: 3, medium: 4, hard: 5, exam_plus: 6 }[difficulty];
    const t = r.int(3, 9);
    const a = [...Array.from({ length: n - 1 }, () => r.int(1, 20)), t, t].sort((x, y) => x - y);
    const b = [...Array.from({ length: n }, () => r.int(1, 20)), t, 25 + r.int(0, 5)].sort((x, y) => x - y);
    if (b[b.length - 1] <= a[a.length - 1]) return null;
    return { a, b };
  },
  program,
  stem: (p) => `Sorted lists a = ${p.a.join(" → ")} and b = ${p.b.join(" → ")} are merged with a dummy head (ties take from a), then duplicates are removed from the merged sorted list, keeping one copy of each value. The program prints the merged list, "|", and the de-duplicated list. What is printed?`,
  watchedVars: ["tail", "p"],
  lineTags: [["dummy = tail", "dummy-head"], ["x.v <= y.v", "merge-sorted-lists"], ["p.next.v == p.v", "remove-duplicates-sorted"]],
  mutations: () => [
    { mut: "remainderLost", tag: "merge-remainder-lost", whyWrong: "This output attaches only a's leftovers. When a runs out first, b's remaining nodes must be linked: tail.next = x if x else y." },
    { mut: "advanceAfter", tag: "dedup-advance-after-delete", whyWrong: "This output moves p on right after unlinking a duplicate, so a third copy in a row survives. p stays put until its next value differs." },
    { mut: "removeAll", tag: "dedup-removes-all", whyWrong: "This output removes every copy of a repeated value. De-duplication keeps one copy of each." },
  ],
  explain: (_p, answer) => `The merge splices nodes in sorted order and appends whichever list is left. On the sorted result, p unlinks each following node with the same value and only advances when the value changes. Output: ${answer}`,
});
