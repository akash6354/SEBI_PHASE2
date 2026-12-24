/**
 * Trace questions on validating BSTs with (lo, hi) bounds that narrow on every step. Three trees are checked: a
 * valid BST, one whose only fault is a grandchild on the wrong side of the root, and one with a child on the wrong
 * side of its parent. Wrong options are executed mutations: a parent/child check only, bounds passed unchanged
 * to both children, and the bounds swapped between the left and right subtrees.
 */
import { programTemplate } from "@/lib/templates/kit";

type P = { trees: [string, number[]][]; order: number[] };

function program(_lang: string, p: P, mut: string | null): string {
  const body = mut === "local"
    ? ["    if n.left and n.left.key >= n.key:", "        return False", "    if n.right and n.right.key <= n.key:", "        return False", "    return valid(n.left, lo, hi) and valid(n.right, lo, hi)"]
    : mut === "sameBounds"
      ? ["    if not (lo < n.key < hi):", "        return False", "    return valid(n.left, lo, hi) and valid(n.right, lo, hi)"]
      : mut === "swapped"
        ? ["    if not (lo < n.key < hi):", "        return False", "    return valid(n.left, n.key, hi) and valid(n.right, lo, n.key)"]
        : ["    if not (lo < n.key < hi):", "        return False", "    return valid(n.left, lo, n.key) and valid(n.right, n.key, hi)"];
  return [
    "class Node:",
    "    def __init__(self, key, left=None, right=None):",
    "        self.key, self.left, self.right = key, left, right",
    "",
    "",
    "def from_level(a, i=0):",
    "    if i >= len(a) or a[i] is None:",
    "        return None",
    "    return Node(a[i], from_level(a, 2 * i + 1), from_level(a, 2 * i + 2))",
    "",
    "",
    'def valid(n, lo=float("-inf"), hi=float("inf")):',
    "    if n is None:",
    "        return True",
    ...body,
    "",
    "",
    `trees = [${p.order.map((i) => `[${p.trees[i][1].map((v) => (v < 0 ? "None" : String(v))).join(", ")}]`).join(", ")}]`,
    'print(*[valid(from_level(t)) for t in trees])',
  ].join("\n");
}

export const template = programTemplate<P>({
  id: "tpl-bst-validate-three",
  nodeIds: ["ds.bst.validate"],
  type: "trace",
  subconcepts: ["validate-min-max-bounds", "validate-local-check-bug"],
  languages: ["python"],
  salt: 9283,
  build(r) {
    const R = r.int(40, 60);
    const L = R - r.int(10, 20), Rt = R + r.int(10, 20);
    const LL = L - r.int(2, 6), LR = L + r.int(2, 6);
    const RL = Rt - r.int(2, 6), RR = Rt + r.int(2, 6);
    const good = [R, L, Rt, LL, LR, RL, RR];
    const grand = [R, L, Rt, LL, R + r.int(1, 5), RL, RR];
    const child = [R, L, Rt, LL, LR, Rt + r.int(1, 4), RR];
    if (grand[4] <= L || child[5] >= RR) return null;
    return { trees: [["good", good], ["grand", grand], ["child", child]], order: r.shuffle([0, 1, 2]) };
  },
  program,
  stem: (p) => `Three binary trees are given in level order (children of index i at 2i + 1 and 2i + 2): ${p.order.map((i) => `[${p.trees[i][1].join(", ")}]`).join(", ")}. valid(n, lo, hi) checks lo < key < hi and recurses with (lo, key) on the left and (key, hi) on the right. The program prints valid() for each tree. What is printed?`,
  watchedVars: ["lo", "hi"],
  lineTags: [["lo < n.key < hi", "validate-min-max-bounds"]],
  mutations: () => [
    { mut: "local", tag: "bst-local-check-enough", whyWrong: "This output only compares each node with its children. A grandchild larger than the root, inside the root's left subtree, slips through." },
    { mut: "sameBounds", tag: "bst-bounds-not-narrowed", whyWrong: "This output passes the same (lo, hi) to both children, so no key is ever compared with its ancestors. Each step must narrow the range to the parent's key." },
    { mut: "swapped", tag: "bst-bounds-swapped", whyWrong: "This output gives the left subtree a LOWER bound of the key and the right an upper bound. Left keys must be below the key, right keys above it." },
  ],
  explain: (_p, answer) => `Every key must lie strictly between the bounds inherited from all its ancestors: (lo, key) going left, (key, hi) going right. Output: ${answer}`,
});
