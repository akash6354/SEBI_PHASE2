/**
 * Trace questions on BST queries after inserting keys in a given order: the minimum (leftmost node), the in-order
 * successor of a node that has NO right child (the nearest ancestor whose left subtree contains it), and the k-th
 * smallest key (k-th node of the in-order walk). Wrong options are executed mutations: the root's left child taken
 * as the minimum, the parent taken as the successor, and the k-th node of the PREorder walk.
 */
import { programTemplate } from "@/lib/templates/kit";

type P = { keys: number[]; x: number; k: number };

function program(_lang: string, p: P, mut: string | null): string {
  return [
    "class Node:",
    "    def __init__(self, key):",
    "        self.key, self.left, self.right, self.parent = key, None, None, None",
    "",
    "",
    "def insert(root, key):",
    "    if root is None:",
    "        return Node(key)",
    "    cur = root",
    "    while True:",
    "        side = 'left' if key < cur.key else 'right'",
    "        nxt = getattr(cur, side)",
    "        if nxt is None:",
    "            n = Node(key)",
    "            n.parent = cur",
    "            setattr(cur, side, n)",
    "            return root",
    "        cur = nxt",
    "",
    "",
    "def find(root, key):",
    "    while root.key != key:",
    "        root = root.left if key < root.key else root.right",
    "    return root",
    "",
    "",
    "def walk(n, out):",
    "    if n:",
    ...(mut === "preorder" ? ["        out.append(n.key)", "        walk(n.left, out)"] : ["        walk(n.left, out)", "        out.append(n.key)"]),
    "        walk(n.right, out)",
    "    return out",
    "",
    "",
    "root = None",
    `for key in [${p.keys.join(", ")}]:`,
    "    root = insert(root, key)",
    ...(mut === "leftChild" ? ["lo = root.left.key"] : ["n = root", "while n.left:", "    n = n.left", "lo = n.key"]),
    `x = find(root, ${p.x})`,
    ...(mut === "parent" ? ["succ = x.parent.key"] : ["while x.parent and x is x.parent.right:", "    x = x.parent", "succ = x.parent.key"]),
    `print(lo, succ, walk(root, [])[${p.k} - 1])`,
  ].join("\n");
}

export const template = programTemplate<P>({
  id: "tpl-bst-min-succ-kth",
  nodeIds: ["ds.bst.properties"],
  type: "trace",
  subconcepts: ["bst-min-max", "bst-successor", "bst-kth-smallest", "bst-inorder-sorted"],
  languages: ["python"],
  salt: 4049,
  build(r, difficulty) {
    const n = { easy: 6, medium: 7, hard: 8, exam_plus: 10 }[difficulty];
    const keys = r.shuffle(Array.from({ length: 60 }, (_, i) => i + 10)).slice(0, n);
    type T = { k: number; l?: T; r?: T; p?: T };
    let root: T | undefined;
    const nodes: T[] = [];
    for (const k of keys) {
      const t: T = { k };
      nodes.push(t);
      if (!root) { root = t; continue; }
      let c: T = root;
      for (;;) { if (k < c.k) { if (!c.l) { c.l = t; t.p = c; break; } c = c.l; } else { if (!c.r) { c.r = t; t.p = c; break; } c = c.r; } }
    }
    if (!root!.l || !root!.l.l) return null;
    // x: has no right child, is a RIGHT child, and has an ancestor where it is in the left subtree
    const cands = nodes.filter((t) => !t.r && t.p && t.p.r === t && keys.some((k2) => k2 > t.k));
    if (!cands.length) return null;
    const x = r.pick(cands).k;
    return { keys, x, k: r.int(2, n - 1) };
  },
  program,
  stem: (p) => `Keys ${p.keys.join(", ")} are inserted in this order into an empty BST. The program prints the minimum key, the in-order successor of ${p.x}, and the ${p.k}th smallest key. What is printed?`,
  watchedVars: ["n", "x"],
  lineTags: [["while n.left", "bst-min-max"], ["x is x.parent.right", "bst-successor"], ["walk(n.left, out)", "bst-inorder-sorted"]],
  mutations: (p) => [
    { mut: "leftChild", tag: "bst-min-is-left-child", whyWrong: "This output takes the root's left child as the minimum. Keep going left until there is no left child: the leftmost node." },
    { mut: "parent", tag: "successor-ancestor-case-missed", whyWrong: `This output takes ${p.x}'s parent. ${p.x} has no right subtree and is a right child, so climb until you leave a LEFT subtree; that ancestor is the successor.` },
    { mut: "preorder", tag: "kth-smallest-wrong-order", whyWrong: `This output takes the ${p.k}th node of the preorder walk. Only the in-order walk lists keys in sorted order.` },
  ],
  explain: (_p, answer) => `The minimum is the leftmost node. A node without a right child has as successor the nearest ancestor of which it lies in the LEFT subtree. In-order lists keys sorted, so the k-th in-order key is the k-th smallest. Output: ${answer}`,
});
