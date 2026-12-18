/**
 * Output questions on BST properties: after inserting distinct keys, the program prints the minimum (leftmost),
 * the maximum (rightmost), the inorder successor of a key that has NO right child (so the answer is an
 * ancestor), and the k-th smallest key (k-th in inorder). The correct answer comes from execution; each wrong
 * option is a small program printing what a learner with that misreading predicts for this exact tree.
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type TN = { key: number; left: TN | null; right: TN | null };
const ins = (n: TN | null, k: number): TN => { if (!n) return { key: k, left: null, right: null }; if (k < n.key) n.left = ins(n.left, k); else n.right = ins(n.right, k); return n; };
const inorder = (n: TN | null): number[] => (n ? [...inorder(n.left), n.key, ...inorder(n.right)] : []);
const preorder = (n: TN | null): number[] => (n ? [n.key, ...preorder(n.left), ...preorder(n.right)] : []);
const find = (n: TN | null, k: number): TN | null => (!n ? null : k === n.key ? n : find(k < n.key ? n.left : n.right, k));

function cFamily(lang: "c" | "cpp", keys: number[], x: number, k: number): string {
  const pr = lang === "c"
    ? `    printf("min=%d max=%d succ=%d kth=%d\\n", lo->key, hi->key, succ(root, ${x}), kth);`
    : `    std::cout << "min=" << lo->key << " max=" << hi->key << " succ=" << succ(root, ${x}) << " kth=" << kth << std::endl;`;
  return [
    lang === "c" ? "#include <stdio.h>" : "#include <iostream>\n#include <cstddef>",
    "struct node { int key; struct node *left, *right; };",
    "static struct node pool[16];",
    "static int used = 0, cnt = 0, kth = -1;",
    "struct node *insert(struct node *n, int k) {",
    "    if (n == NULL) { n = &pool[used++]; n->key = k; n->left = n->right = NULL; return n; }",
    "    if (k < n->key) n->left = insert(n->left, k);",
    "    else n->right = insert(n->right, k);",
    "    return n;",
    "}",
    "int succ(const struct node *n, int x) {",
    "    int s = -1;",
    "    while (n != NULL) {",
    "        if (x < n->key) { s = n->key; n = n->left; }",
    "        else n = n->right;",
    "    }",
    "    return s;",
    "}",
    "void walk(const struct node *n, int k) {",
    "    if (n == NULL || kth != -1) return;",
    "    walk(n->left, k);",
    "    if (++cnt == k) kth = n->key;",
    "    walk(n->right, k);",
    "}",
    lang === "c" ? "int main(void) {" : "int main() {",
    `    int keys[] = {${keys.join(", ")}};`,
    "    struct node *root = NULL;",
    `    for (int i = 0; i < ${keys.length}; i++) root = insert(root, keys[i]);`,
    "    const struct node *lo = root, *hi = root;",
    "    while (lo->left != NULL) lo = lo->left;",
    "    while (hi->right != NULL) hi = hi->right;",
    `    walk(root, ${k});`,
    pr,
    "    return 0;",
    "}",
  ].join("\n");
}

function java(keys: number[], x: number, k: number): string {
  return JAVA_MAIN(
    [
      "        Node root = null;",
      `        for (int key : new int[]{${keys.join(", ")}}) root = insert(root, key);`,
      "        Node lo = root, hi = root;",
      "        while (lo.left != null) lo = lo.left;",
      "        while (hi.right != null) hi = hi.right;",
      `        walk(root, ${k});`,
      `        System.out.println("min=" + lo.key + " max=" + hi.key + " succ=" + succ(root, ${x}) + " kth=" + kth);`,
    ].join("\n"),
    [
      "    static class Node { int key; Node left, right; Node(int k) { key = k; } }",
      "    static int cnt = 0, kth = -1;",
      "    static Node insert(Node n, int k) {",
      "        if (n == null) return new Node(k);",
      "        if (k < n.key) n.left = insert(n.left, k);",
      "        else n.right = insert(n.right, k);",
      "        return n;",
      "    }",
      "    static int succ(Node n, int x) {",
      "        int s = -1;",
      "        while (n != null) {",
      "            if (x < n.key) { s = n.key; n = n.left; }",
      "            else n = n.right;",
      "        }",
      "        return s;",
      "    }",
      "    static void walk(Node n, int k) {",
      "        if (n == null || kth != -1) return;",
      "        walk(n.left, k);",
      "        if (++cnt == k) kth = n.key;",
      "        walk(n.right, k);",
      "    }",
    ].join("\n"),
  );
}

function python(keys: number[], x: number, k: number): string {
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
    "def succ(n, x):",
    "    s = -1",
    "    while n is not None:",
    "        if x < n.key:",
    "            s, n = n.key, n.left",
    "        else:",
    "            n = n.right",
    "    return s",
    "def inorder(n):",
    "    return inorder(n.left) + [n.key] + inorder(n.right) if n else []",
    "root = None",
    `for key in [${keys.join(", ")}]:`,
    "    root = insert(root, key)",
    "lo = hi = root",
    "while lo.left:",
    "    lo = lo.left",
    "while hi.right:",
    "    hi = hi.right",
    `print(f"min={lo.key} max={hi.key} succ={succ(root, ${x})} kth={inorder(root)[${k} - 1]}")`,
  ].join("\n");
}

function literal(lang: Lang, text: string): string {
  if (lang === "python") return `print("${text}")`;
  if (lang === "java") return JAVA_MAIN(`        System.out.println("${text}");`);
  if (lang === "cpp") return CPP_MAIN(`    std::cout << "${text}" << std::endl;`);
  return C_MAIN(`    printf("${text}\\n");`);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-bst-queries",
  version: "1",
  nodeIds: ["ds.bst.properties"],
  type: "output",
  subconcepts: ["bst-min-max", "bst-successor", "bst-kth-smallest", "bst-inorder-sorted"],
  languages: LANGS,
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 7777);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const n = { easy: 7, medium: 8, hard: 9, exam_plus: 10 }[difficulty];
    const keys = r.shuffle(Array.from({ length: 30 }, (_, i) => (i + 1) * 2)).slice(0, n);
    let root: TN | null = null;
    for (const key of keys) root = ins(root, key);
    const sorted = inorder(root);
    // x: has no right child and is not the maximum → successor is an ancestor
    const cands = sorted.filter((v) => v !== sorted[sorted.length - 1] && find(root, v)!.right === null);
    if (cands.length === 0 || !root!.left || !root!.right) return null;
    const x = cands[r.int(0, cands.length - 1)];
    const k = r.int(2, n - 1);
    const pre = preorder(root);
    if (pre[k - 1] === sorted[k - 1]) return null;
    const truth = { min: sorted[0], max: sorted[n - 1], succ: sorted[sorted.indexOf(x) + 1], kth: sorted[k - 1] };
    const fmt = (t: typeof truth) => `min=${t.min} max=${t.max} succ=${t.succ} kth=${t.kth}`;
    const code: Partial<Record<Lang, string>> = { c: cFamily("c", keys, x, k), cpp: cFamily("cpp", keys, x, k), java: java(keys, x, k), python: python(keys, x, k) };
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) lineTags[l] = tagLines(code[l]!, [["lo->left", "bst-min-max"], ["lo.left", "bst-min-max"], ["s = n->key", "bst-successor"], ["s = n.key", "bst-successor"], ["s, n = n.key", "bst-successor"], ["++cnt == k", "bst-kth-smallest"], ["inorder(root)[", "bst-kth-smallest"]]);
    const lit = (t: typeof truth) => Object.fromEntries(LANGS.map((l) => [l, literal(l, fmt(t))]));
    return {
      params: { keys, x, k },
      stem: `Keys ${keys.join(", ")} are inserted in that order into an empty BST. The program prints the minimum, the maximum, the inorder successor of ${x}, and the ${k}-th smallest key. What is printed?`,
      difficulty,
      watchedVars: ["n", "s"],
      code,
      lineTags,
      mutations: [
        { tag: "bst-min-is-left-child", whyWrong: "This output takes the root's children as the minimum and maximum. The minimum is the LEFTMOST node (keep going left), the maximum the rightmost.", code: lit({ ...truth, min: root!.left!.key, max: root!.right!.key }) },
        { tag: "successor-ancestor-case-missed", whyWrong: `This output reports no successor (−1) because ${x} has no right child. The successor is then the lowest ancestor whose left subtree contains ${x}.`, code: lit({ ...truth, succ: -1 }) },
        { tag: "kth-smallest-wrong-order", whyWrong: `This output counts ${k} nodes in preorder. The k-th smallest is the k-th node in INORDER, which visits keys in sorted order.`, code: lit({ ...truth, kth: pre[k - 1] }) },
        { tag: "successor-vs-predecessor", whyWrong: `This output gives the inorder predecessor of ${x} (the next smaller key) instead of the successor (the next larger key).`, code: lit({ ...truth, succ: sorted.indexOf(x) > 0 ? sorted[sorted.indexOf(x) - 1] : -1 }) },
      ],
      explain: (answer) => `Inorder of a BST is sorted: ${sorted.join(", ")}. Min = leftmost, max = rightmost, successor = next key in that order (an ancestor when there is no right subtree), k-th smallest = k-th key in that order. Output: ${answer}`,
    };
  },
};
