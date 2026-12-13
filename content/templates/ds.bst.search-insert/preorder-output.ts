/**
 * Random insertion orders into a plain BST; the program prints the preorder. Wrong options come from
 * programs with one classic mistake: swapped direction, equal keys sent left, or the wrong traversal.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "swap" | "dupleft" | "inorder" | "postorder";

function makeKeys(seed: number): { keys: number[]; difficulty: Difficulty } | null {
  const r = prng(seed + 8675309);
  const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
  const n = { easy: 5, medium: 6, hard: 7, exam_plus: r.int(8, 9) }[difficulty];
  const pool = Array.from({ length: 40 }, (_, i) => (i + 1) * (difficulty === "easy" ? 1 : 2));
  const keys = r.shuffle(pool).slice(0, n);
  // hard and exam_plus repeat one key so the equal-key policy matters
  if (difficulty === "hard" || difficulty === "exam_plus") keys.splice(r.int(2, n - 1), 0, keys[r.int(0, 1)]);
  return { keys, difficulty };
}

function program(lang: Lang, keys: number[], mut: Mut): string {
  const goLeftPy = mut === "swap" ? "key > n.key" : mut === "dupleft" ? "key <= n.key" : "key < n.key";
  const goLeftJava = mut === "swap" ? "k > n.key" : mut === "dupleft" ? "k <= n.key" : "k < n.key";
  if (lang === "python") {
    const walk = mut === "inorder" ? "walk(n.left) + [n.key] + walk(n.right)" : mut === "postorder" ? "walk(n.left) + walk(n.right) + [n.key]" : "[n.key] + walk(n.left) + walk(n.right)";
    return [
      "class Node:",
      "    def __init__(self, key):",
      "        self.key, self.left, self.right = key, None, None",
      "def insert(n, key):",
      "    if n is None:",
      "        return Node(key)",
      `    if ${goLeftPy}:`,
      "        n.left = insert(n.left, key)",
      "    else:",
      "        n.right = insert(n.right, key)",
      "    return n",
      "def walk(n):",
      `    return ${walk} if n else []`,
      "root = None",
      `for k in [${keys.join(", ")}]:`,
      "    root = insert(root, k)",
      "print(*walk(root))",
    ].join("\n");
  }
  const order = mut === "inorder" ? ["walk(n.left, sb);", "sb.append(sb.length() > 0 ? \" \" : \"\").append(n.key);", "walk(n.right, sb);"]
    : mut === "postorder" ? ["walk(n.left, sb);", "walk(n.right, sb);", "sb.append(sb.length() > 0 ? \" \" : \"\").append(n.key);"]
    : ["sb.append(sb.length() > 0 ? \" \" : \"\").append(n.key);", "walk(n.left, sb);", "walk(n.right, sb);"];
  return [
    "public class Main {",
    "    static class Node { int key; Node left, right; Node(int k) { key = k; } }",
    "    static Node insert(Node n, int k) {",
    "        if (n == null) return new Node(k);",
    `        if (${goLeftJava}) n.left = insert(n.left, k);`,
    "        else n.right = insert(n.right, k);",
    "        return n;",
    "    }",
    "    static void walk(Node n, StringBuilder sb) {",
    "        if (n == null) return;",
    ...order.map((x) => "        " + x),
    "    }",
    "    public static void main(String[] args) {",
    "        Node root = null;",
    `        for (int k : new int[]{${keys.join(", ")}}) root = insert(root, k);`,
    "        StringBuilder sb = new StringBuilder();",
    "        walk(root, sb);",
    "        System.out.println(sb);",
    "    }",
    "}",
  ].join("\n");
}

const LANGS: Lang[] = ["java", "python"];
const WHY: Record<Exclude<Mut, null>, [string, string]> = {
  swap: ["bst-direction-swapped", "This builds the mirror image: larger keys sent left. Smaller keys go LEFT, larger keys go RIGHT."],
  dupleft: ["bst-duplicates-policy", "This sends equal keys to the left. The code uses key < n.key to go left, so an equal key goes RIGHT."],
  inorder: ["wrong-traversal-order", "This is the inorder (sorted) order. Preorder lists a node before its left and right subtrees."],
  postorder: ["wrong-traversal-order", "This is postorder (children before the node). Preorder lists each node FIRST."],
};

export const template: Template = {
  id: "tpl-bst-preorder",
  version: "1",
  nodeIds: ["ds.bst.search-insert"],
  type: "output",
  subconcepts: ["bst-insert", "bst-shape-from-order", "bst-duplicates-policy"],
  languages: LANGS,
  seeds: 200,
  generate(seed) {
    const g = makeKeys(seed);
    if (!g) return null;
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, g.keys, null);
      lineTags[l] = tagLines(code[l]!, [["key < n.key", "bst-insert"], ["k < n.key", "bst-insert"], ["return Node(key)", "bst-insert"], ["return new Node(k)", "bst-insert"], ["root = insert", "bst-shape-from-order"]]);
    }
    return {
      params: { keys: g.keys },
      stem: `${g.keys.join(", ")} are inserted in that order into an empty BST (equal keys go right). The program prints the preorder. What does it print?`,
      difficulty: g.difficulty,
      watchedVars: ["root"],
      code,
      lineTags,
      mutations: (Object.keys(WHY) as Exclude<Mut, null>[]).map((m) => ({ tag: WHY[m][0], whyWrong: WHY[m][1], code: Object.fromEntries(LANGS.map((l) => [l, program(l, g.keys, m)])) })),
      explain: (answer) => `The first key (${g.keys[0]}) is the root forever. Each later key walks down — smaller left, otherwise right — and becomes a new leaf. Preorder visits a node, then its left subtree, then its right subtree: ${answer}`,
    };
  },
};
