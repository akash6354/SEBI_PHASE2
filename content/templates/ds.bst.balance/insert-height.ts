/**
 * Output questions on how insertion order shapes a plain (unbalanced) BST. Keys are inserted into a BST of
 * linked nodes; the program prints the height in edges (empty = -1) and the root's balance factor
 * height(left) - height(right). Wrong options: executed mutations that count height in nodes and compute the
 * balance factor as right - left, plus the modelled belief that a BST stays balanced (height = floor(log2 n)).
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg, literal } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "nodes" | "bfSign";
type P = { keys: number[] };

function program(lang: Lang, p: P, m: Mut): string {
  const empty = m === "nodes" ? "0" : "-1";
  const bf = m === "bfSign" ? "h(root.right) - h(root.left)" : "h(root.left) - h(root.right)";
  if (lang === "python") {
    return [
      "class Node:",
      "    def __init__(self, k):",
      "        self.k, self.left, self.right = k, None, None",
      "def insert(n, k):",
      "    if n is None:",
      "        return Node(k)",
      "    if k < n.k:",
      "        n.left = insert(n.left, k)",
      "    else:",
      "        n.right = insert(n.right, k)",
      "    return n",
      "def h(n):",
      `    return ${empty} if n is None else 1 + max(h(n.left), h(n.right))`,
      "root = None",
      `for k in [${p.keys.join(", ")}]:`,
      "    root = insert(root, k)",
      `print("height=" + str(h(root)), "bf=" + str(${bf}))`,
    ].join("\n");
  }
  const java = lang === "java";
  if (java) {
    const extra = [
      "    static class Node { int k; Node left, right; Node(int k) { this.k = k; } }",
      "    static Node insert(Node n, int k) { if (n == null) return new Node(k); if (k < n.k) n.left = insert(n.left, k); else n.right = insert(n.right, k); return n; }",
      `    static int h(Node n) { return n == null ? ${empty} : 1 + Math.max(h(n.left), h(n.right)); }`,
    ].join("\n");
    return javaProg(["Node root = null;", `for (int k : new int[] {${p.keys.join(", ")}}) root = insert(root, k);`, `System.out.println("height=" + h(root) + " bf=" + (${bf}));`], extra);
  }
  const extra = [
    "struct Node { int k; std::unique_ptr<Node> left, right; explicit Node(int key) : k(key) {} };",
    "void insert(std::unique_ptr<Node> &n, int k) { if (!n) { n = std::make_unique<Node>(k); return; } insert(k < n->k ? n->left : n->right, k); }",
    `int h(const std::unique_ptr<Node> &n) { return n ? 1 + std::max(h(n->left), h(n->right)) : ${empty}; }`,
  ].join("\n");
  return cppProg(["std::unique_ptr<Node> root;", `for (int k : {${p.keys.join(", ")}}) insert(root, k);`, `std::cout << "height=" << h(root) << " bf=" << (${bf.replace(/root\.(left|right)/g, "root->$1")}) << std::endl;`], extra, "#include <algorithm>\n#include <iostream>\n#include <memory>");
}

export const template: Template = {
  id: "tpl-bst-insert-height",
  version: "1",
  nodeIds: ["ds.bst.balance"],
  type: "output",
  subconcepts: ["skewed-bst", "balance-factor", "bst-height-complexity"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 8039);
    const difficulty = difficultyOf(seed);
    const n = { easy: 5, medium: 6, hard: 7, exam_plus: 8 }[difficulty];
    const base = r.shuffle(Array.from({ length: 40 }, (_, x) => x + 1)).slice(0, n);
    // mostly-sorted orders make a skewed tree: sort, then perturb a little
    const desc = r.chance(0.5);
    const keys = r.chance(0.6) ? [...base].sort((a, b) => (desc ? b - a : a - b)) : base;
    if (r.chance(0.5)) { const i = r.int(0, n - 2); [keys[i], keys[i + 1]] = [keys[i + 1], keys[i]]; }
    const p: P = { keys };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["k < n", "skewed-bst"], ["h(root.left) - h(root.right)", "balance-factor"], ["h(root->left) - h(root->right)", "balance-factor"], ["1 + max", "bst-height-complexity"], ["1 + Math.max", "bst-height-complexity"], ["1 + std::max", "bst-height-complexity"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    // the balanced belief: height floor(log2 n), root perfectly balanced
    const balanced = `height=${Math.floor(Math.log2(n))} bf=0`;
    return {
      params: p,
      stem: `Keys ${keys.join(", ")} are inserted in this order into an ordinary (non-self-balancing) BST. The program prints the tree's height in edges (empty tree = -1) and the root's balance factor height(left) - height(right). What is printed?`,
      difficulty,
      watchedVars: ["root"],
      code,
      lineTags,
      mutations: [
        { tag: "height-convention-mixed", whyWrong: "This output counts height in nodes (empty tree = 0). Here height counts edges, so a single node has height 0 and an empty tree -1.", code: mut("nodes") },
        { tag: "balance-factor-sign", whyWrong: "This output computes height(right) - height(left). The balance factor here is left minus right.", code: mut("bfSign") },
        { tag: "skewed-bst-assumed-balanced", whyWrong: `This output assumes the BST stays balanced (height ⌊log2 ${n}⌋). A plain BST keeps whatever shape the insertion order gives; nearly sorted keys make a long chain.`, code: Object.fromEntries(LANGS3.map((l) => [l, literal(l, balanced)])) },
      ],
      explain: (answer) => `Each key goes left if smaller, right otherwise, so the order ${keys.join(", ")} decides the shape. Height counts edges on the longest root-to-leaf path. Output: ${answer}`,
    };
  },
};
