/**
 * Output questions on BST deletion: distinct keys are inserted, one key that has children is deleted
 * (two children → replaced by the inorder successor), and the preorder is printed. Wrong options are executed
 * mutations: predecessor used instead of successor, successor copied but not removed, whole subtree dropped,
 * node replaced by its left child, recursive result not stored, inorder printed instead of preorder.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "pred" | "keepSucc" | "subtree" | "childUp" | "relink" | "inorder";

type TNode = { key: number; left: TNode | null; right: TNode | null };
function ins(n: TNode | null, k: number): TNode {
  if (!n) return { key: k, left: null, right: null };
  if (k < n.key) n.left = ins(n.left, k); else n.right = ins(n.right, k);
  return n;
}
function nodes(n: TNode | null, depth = 0, out: { n: TNode; depth: number }[] = []) {
  if (!n) return out;
  out.push({ n, depth });
  nodes(n.left, depth + 1, out); nodes(n.right, depth + 1, out);
  return out;
}

function program(lang: Lang, keys: number[], k: number, mut: Mut): string {
  // Written out per language for readability of the shown code.
  const succSide = mut === "pred" ? "left" : "right";
  const walkSide = mut === "pred" ? "right" : "left";
  const store = mut !== "relink";
  if (lang === "python") {
    const found = mut === "subtree" ? ["        return None"] : [
      "        if n.left is None:",
      "            return n.right",
      ...(mut === "childUp" ? ["        return n.left"] : [
        "        if n.right is None:",
        "            return n.left",
        `        s = n.${succSide}`,
        `        while s.${walkSide} is not None:`,
        `            s = s.${walkSide}`,
        "        n.key = s.key",
        ...(mut === "keepSucc" ? [] : [`        n.${succSide} = delete(n.${succSide}, s.key)`]),
      ]),
    ];
    const walk = mut === "inorder" ? "walk(n.left) + [n.key] + walk(n.right)" : "[n.key] + walk(n.left) + walk(n.right)";
    return [
      "class Node:",
      "    def __init__(self, key):",
      "        self.key, self.left, self.right = key, None, None",
      "def insert(n, key):",
      "    if n is None:",
      "        return Node(key)",
      "    if key < n.key:",
      "        n.left = insert(n.left, key)",
      "    else:",
      "        n.right = insert(n.right, key)",
      "    return n",
      "def delete(n, key):",
      "    if n is None:",
      "        return None",
      "    if key < n.key:",
      store ? "        n.left = delete(n.left, key)" : "        delete(n.left, key)",
      "    elif key > n.key:",
      store ? "        n.right = delete(n.right, key)" : "        delete(n.right, key)",
      "    else:",
      ...found,
      "    return n",
      "def walk(n):",
      `    return ${walk} if n else []`,
      "root = None",
      `for k in [${keys.join(", ")}]:`,
      "    root = insert(root, k)",
      `root = delete(root, ${k})`,
      "print(*walk(root))",
    ].join("\n");
  }
  if (lang === "java") {
    const found = mut === "subtree" ? ["            return null;"] : [
      "            if (n.left == null) return n.right;",
      ...(mut === "childUp" ? ["            return n.left;"] : [
        "            if (n.right == null) return n.left;",
        `            Node s = n.${succSide};`,
        `            while (s.${walkSide} != null) s = s.${walkSide};`,
        "            n.key = s.key;",
        ...(mut === "keepSucc" ? [] : [`            n.${succSide} = delete(n.${succSide}, s.key);`]),
      ]),
    ];
    const order = mut === "inorder"
      ? ["        walk(n.left, sb);", "        sb.append(sb.length() > 0 ? \" \" : \"\").append(n.key);", "        walk(n.right, sb);"]
      : ["        sb.append(sb.length() > 0 ? \" \" : \"\").append(n.key);", "        walk(n.left, sb);", "        walk(n.right, sb);"];
    return [
      "public class Main {",
      "    static class Node { int key; Node left, right; Node(int k) { key = k; } }",
      "    static Node insert(Node n, int k) {",
      "        if (n == null) return new Node(k);",
      "        if (k < n.key) n.left = insert(n.left, k);",
      "        else n.right = insert(n.right, k);",
      "        return n;",
      "    }",
      "    static Node delete(Node n, int k) {",
      "        if (n == null) return null;",
      store ? "        if (k < n.key) n.left = delete(n.left, k);" : "        if (k < n.key) delete(n.left, k);",
      store ? "        else if (k > n.key) n.right = delete(n.right, k);" : "        else if (k > n.key) delete(n.right, k);",
      "        else {",
      ...found,
      "        }",
      "        return n;",
      "    }",
      "    static void walk(Node n, StringBuilder sb) {",
      "        if (n == null) return;",
      ...order,
      "    }",
      "    public static void main(String[] args) {",
      "        Node root = null;",
      `        for (int k : new int[]{${keys.join(", ")}}) root = insert(root, k);`,
      `        root = delete(root, ${k});`,
      "        StringBuilder sb = new StringBuilder();",
      "        walk(root, sb);",
      "        System.out.println(sb);",
      "    }",
      "}",
    ].join("\n");
  }
  // C and C++ share the pointer code; C++ prints with iostream.
  const found = mut === "subtree" ? ["        return NULL;"] : [
    "        if (n->left == NULL) return n->right;",
    ...(mut === "childUp" ? ["        return n->left;"] : [
      "        if (n->right == NULL) return n->left;",
      `        struct node *s = n->${succSide};`,
      `        while (s->${walkSide} != NULL) s = s->${walkSide};`,
      "        n->key = s->key;",
      ...(mut === "keepSucc" ? [] : [`        n->${succSide} = del(n->${succSide}, s->key);`]),
    ]),
  ];
  const visit = lang === "c" ? "printf(first ? \"%d\" : \" %d\", n->key); first = 0;" : "std::cout << (first ? \"\" : \" \") << n->key; first = 0;";
  const steps = mut === "inorder" ? ["walk(n->left);", visit, "walk(n->right);"] : [visit, "walk(n->left);", "walk(n->right);"];
  const lines = [
    ...(lang === "c" ? ["#include <stdio.h>"] : ["#include <iostream>", "#include <cstddef>"]),
    "struct node { int key; struct node *left, *right; };",
    "static struct node pool[16];",
    "static int used = 0, first = 1;",
    "struct node *insert(struct node *n, int k) {",
    "    if (n == NULL) {",
    "        n = &pool[used++];",
    "        n->key = k; n->left = n->right = NULL;",
    "        return n;",
    "    }",
    "    if (k < n->key) n->left = insert(n->left, k);",
    "    else n->right = insert(n->right, k);",
    "    return n;",
    "}",
    "struct node *del(struct node *n, int k) {",
    "    if (n == NULL) return NULL;",
    store ? "    if (k < n->key) n->left = del(n->left, k);" : "    if (k < n->key) del(n->left, k);",
    store ? "    else if (k > n->key) n->right = del(n->right, k);" : "    else if (k > n->key) del(n->right, k);",
    "    else {",
    ...found,
    "    }",
    "    return n;",
    "}",
    "void walk(const struct node *n) {",
    "    if (n == NULL) return;",
    ...steps.map((x) => "    " + x),
    "}",
    lang === "c" ? "int main(void) {" : "int main() {",
    `    int keys[] = {${keys.join(", ")}};`,
    "    struct node *root = NULL;",
    `    for (int i = 0; i < ${keys.length}; i++) root = insert(root, keys[i]);`,
    `    root = del(root, ${k});`,
    "    walk(root);",
    lang === "c" ? "    printf(\"\\n\");" : "    std::cout << std::endl;",
    "    return 0;",
    "}",
  ];
  return lines.join("\n");
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

const WHY: Record<Exclude<Mut, null>, [string, string]> = {
  pred: ["successor-vs-predecessor", "This output copies the inorder PREDECESSOR (largest key on the left). The question uses the inorder successor: the smallest key in the right subtree."],
  keepSucc: ["bst-delete-relink-forgotten", "This output copies the successor's key into the node but never deletes the successor itself, so that key now appears twice."],
  subtree: ["bst-delete-two-children-wrong", "This output removes the node together with its whole subtree. Only the one key is deleted; its children stay in the tree."],
  childUp: ["bst-delete-two-children-wrong", "This output puts the left child in the node's place and loses the right subtree. A node with two children takes its inorder successor's key instead."],
  relink: ["bst-delete-relink-forgotten", "This output calls delete on the subtree without storing the returned subtree, so the parent still points at the removed node."],
  inorder: ["wrong-traversal-order", "This is the inorder (sorted) listing of the remaining keys; the program prints the preorder (node, left, right)."],
};

export const template: Template = {
  id: "tpl-bst-delete-preorder",
  version: "1",
  nodeIds: ["ds.bst.delete"],
  type: "output",
  subconcepts: ["bst-delete-one-child", "bst-delete-two-children", "inorder-successor-replace"],
  languages: LANGS,
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 2718);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const n = { easy: 6, medium: 7, hard: 8, exam_plus: 9 }[difficulty];
    const pool = Array.from({ length: 30 }, (_, i) => (i + 1) * 3);
    const keys = r.shuffle(pool).slice(0, n);
    let root: TNode | null = null;
    for (const k of keys) root = ins(root, k);
    const all = nodes(root);
    const cands = difficulty === "easy"
      ? all.filter((x) => x.depth > 0 && (x.n.left === null) !== (x.n.right === null))
      : all.filter((x) => x.n.left !== null && x.n.right !== null && (difficulty === "medium" || x.n.right!.left !== null));
    if (cands.length === 0) return null;
    const k = cands[r.int(0, cands.length - 1)].n.key;
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, keys, k, null);
      lineTags[l] = tagLines(code[l]!, [["return n.right", "bst-delete-one-child"], ["return n->right", "bst-delete-one-child"], ["s.left", "inorder-successor-replace"], ["s->left", "inorder-successor-replace"], ["s.key)", "bst-delete-two-children"], ["s->key)", "bst-delete-two-children"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, keys, k, mm)]));
    return {
      params: { keys, k },
      stem: `Keys ${keys.join(", ")} are inserted in that order into an empty BST. Then ${k} is deleted (a node with two children takes its inorder successor's key). What preorder is printed?`,
      difficulty,
      watchedVars: ["n", "s"],
      code,
      lineTags,
      mutations: (["pred", "keepSucc", "subtree", "relink", "childUp", "inorder"] as const).map((m) => ({ tag: WHY[m][0], whyWrong: WHY[m][1], code: mut(m) })),
      explain: (answer) => `Find ${k}. With one child, the child takes its place. With two children, copy the smallest key of its right subtree (the inorder successor) into it, then delete that successor from the right subtree. Preorder: ${answer}`,
    };
  },
};
