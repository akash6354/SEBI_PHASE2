/**
 * Output questions on deleting from a linked BST the two simple cases: a LEAF (just unlink it) and a node with ONE
 * child (its parent adopts that child, keeping the whole subtree). Keys are inserted, the two deletions run, and
 * the inorder and preorder are printed. Wrong options are executed mutations: the one-child node deleted together
 * with its subtree, the one-child node replaced by its child's value only (the child's own subtree lost), and the
 * leaf deletion leaving a placeholder 0 instead of removing the node.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "dropSubtree" | "valueOnly" | "leafZero";
type P = { keys: number[]; leaf: number; one: number };

function program(lang: Lang, p: P, m: Mut): string {
  if (lang === "python") {
    const oneCase = m === "dropSubtree" ? ["        if n.left is None or n.right is None:", "            return None"] : m === "valueOnly" ? ["        if n.left is None or n.right is None:", "            c = n.left or n.right", "            n.k, n.left, n.right = c.k, None, None", "            return n"] : ["        if n.left is None:", "            return n.right", "        if n.right is None:", "            return n.left"];
    return [
      "class N:",
      "    def __init__(self, k):",
      "        self.k, self.left, self.right = k, None, None",
      "def ins(n, k):",
      "    if n is None:",
      "        return N(k)",
      "    if k < n.k:",
      "        n.left = ins(n.left, k)",
      "    else:",
      "        n.right = ins(n.right, k)",
      "    return n",
      "def delete(n, k):",
      "    if n is None:",
      "        return None",
      "    if k < n.k:",
      "        n.left = delete(n.left, k)",
      "    elif k > n.k:",
      "        n.right = delete(n.right, k)",
      "    else:",
      "        if n.left is None and n.right is None:",
      `            ${m === "leafZero" ? "n.k = 0\n            return n" : "return None"}`,
      ...oneCase,
      "    return n",
      "def ino(n):",
      "    return ino(n.left) + [n.k] + ino(n.right) if n else []",
      "def pre(n):",
      "    return [n.k] + pre(n.left) + pre(n.right) if n else []",
      "root = None",
      `for k in [${p.keys.join(", ")}]:`,
      "    root = ins(root, k)",
      `root = delete(root, ${p.leaf})`,
      `root = delete(root, ${p.one})`,
      'print(" ".join(map(str, ino(root))), "|", " ".join(map(str, pre(root))))',
    ].join("\n");
  }
  const java = lang === "java";
  const N = java ? "N" : "N*";
  const nil = java ? "null" : "nullptr";
  const dot = java ? "." : "->";
  const oneCase = m === "dropSubtree"
    ? [`if (n${dot}left == ${nil} || n${dot}right == ${nil}) return ${nil};`]
    : m === "valueOnly"
      ? [`if (n${dot}left == ${nil} || n${dot}right == ${nil}) { ${N} c = n${dot}left != ${nil} ? n${dot}left : n${dot}right; n${dot}k = c${dot}k; n${dot}left = ${nil}; n${dot}right = ${nil}; return n; }`]
      : [`if (n${dot}left == ${nil}) return n${dot}right;`, `if (n${dot}right == ${nil}) return n${dot}left;`];
  const st = java ? "    static " : "";
  const helper = [
    java ? "    static class N { int k; N left, right; N(int k) { this.k = k; } }" : "struct N { int k; N *left = nullptr, *right = nullptr; explicit N(int key) : k(key) {} };",
    java ? "    static java.util.List<N> pool = new java.util.ArrayList<>();" : "std::vector<std::unique_ptr<N>> pool;",
    `${st}${N} make(int k) { ${java ? "N n = new N(k); pool.add(n); return n;" : "pool.push_back(std::make_unique<N>(k)); return pool.back().get();"} }`,
    `${st}${N} ins(${N} n, int k) { if (n == ${nil}) return make(k); if (k < n${dot}k) n${dot}left = ins(n${dot}left, k); else n${dot}right = ins(n${dot}right, k); return n; }`,
    `${st}${N} del(${N} n, int k) {`,
    `        if (n == ${nil}) return ${nil};`,
    `        if (k < n${dot}k) n${dot}left = del(n${dot}left, k);`,
    `        else if (k > n${dot}k) n${dot}right = del(n${dot}right, k);`,
    `        else {`,
    `            if (n${dot}left == ${nil} && n${dot}right == ${nil}) ${m === "leafZero" ? `{ n${dot}k = 0; return n; }` : `return ${nil};`}`,
    ...oneCase.map((l) => `            ${l}`),
    "        }",
    "        return n;",
    "    }",
    `${st}void ino(${N} n, ${java ? "StringBuilder" : "std::string &"} s) { if (n == ${nil}) return; ino(n${dot}left, s); ${java ? 's.append(n.k).append(" ");' : 's += std::to_string(n->k) + " ";'} ino(n${dot}right, s); }`,
    `${st}void pre(${N} n, ${java ? "StringBuilder" : "std::string &"} s) { if (n == ${nil}) return; ${java ? 's.append(" ").append(n.k);' : 's += " " + std::to_string(n->k);'} pre(n${dot}left, s); pre(n${dot}right, s); }`,
  ].join("\n");
  const lines = [
    `${N} root = ${nil};`,
    `for (int k : ${java ? `new int[] {${p.keys.join(", ")}}` : `{${p.keys.join(", ")}}`}) root = ins(root, k);`,
    `root = del(root, ${p.leaf});`,
    `root = del(root, ${p.one});`,
    java ? "StringBuilder a = new StringBuilder(), b = new StringBuilder();" : "std::string a, b;",
    "ino(root, a); pre(root, b);",
    java ? 'System.out.println(a + "|" + b);' : 'std::cout << a << "|" << b << std::endl;',
  ];
  return java ? javaProg(lines, helper) : cppProg(lines, helper, "#include <iostream>\n#include <memory>\n#include <string>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-bst-delete-leaf-one",
  version: "1",
  nodeIds: ["ds.bst.delete"],
  type: "output",
  subconcepts: ["bst-delete-leaf", "bst-delete-one-child"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 6091);
    const difficulty = difficultyOf(seed);
    const n = { easy: 6, medium: 7, hard: 8, exam_plus: 9 }[difficulty];
    const keys = r.shuffle(Array.from({ length: 40 }, (_, k) => k + 1)).slice(0, n);
    // simulate to choose a leaf and a node with exactly one child whose child has its own subtree (when possible)
    type T = { k: number; l: T | null; rt: T | null };
    let root: T | null = null;
    const ins = (t: T | null, k: number): T => { if (!t) return { k, l: null, rt: null }; if (k < t.k) t.l = ins(t.l, k); else t.rt = ins(t.rt, k); return t; };
    for (const k of keys) root = ins(root, k);
    const all: T[] = [];
    const walk = (t: T | null) => { if (t) { all.push(t); walk(t.l); walk(t.rt); } };
    walk(root);
    const leaves = all.filter((t) => !t.l && !t.rt);
    const ones = all.filter((t) => (!t.l) !== (!t.rt));
    const good = ones.filter((t) => { const c = t.l ?? t.rt!; return c.l || c.rt; });
    const one = (good.length ? r.pick(good) : ones.length ? r.pick(ones) : null)?.k;
    const leafCands = leaves.filter((t) => t.k !== one && !(ones.find((o) => o.k === one) && (ones.find((o) => o.k === one)!.l?.k === t.k || ones.find((o) => o.k === one)!.rt?.k === t.k)));
    if (one === undefined || !leafCands.length) return null;
    const leaf = r.pick(leafCands).k;
    const p: P = { keys, leaf, one };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["is None and n.right is None", "bst-delete-leaf"], ["== nullptr && ", "bst-delete-leaf"], ["== null && ", "bst-delete-leaf"], ["return n.right", "bst-delete-one-child"], ["return n->right", "bst-delete-one-child"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Keys ${keys.join(", ")} are inserted into a BST. Then ${leaf} (a leaf) is deleted, and then ${one} (a node with one child). The program prints the inorder, then "|", then the preorder. What is printed?`,
      difficulty,
      watchedVars: ["root", "n"],
      code,
      lineTags,
      mutations: [
        { tag: "bst-delete-relink-forgotten", whyWrong: "This output removes the one-child node together with its child's subtree. The parent must adopt the child, so the subtree stays in the tree.", code: mut("dropSubtree") },
        { tag: "bst-delete-one-child-value-copy", whyWrong: "This output copies the child's key up and drops the child's own children. Replace the node by the child itself (the whole subtree), not just its key.", code: mut("valueOnly") },
        { tag: "bst-delete-leaf-placeholder", whyWrong: "This output leaves the deleted leaf in place with a 0. Deleting a leaf simply removes it: its parent's link becomes empty.", code: mut("leafZero") },
      ],
      explain: (answer) => `Deleting a leaf unlinks it; deleting a one-child node links its parent directly to that child, so the inorder (sorted keys) just loses the two keys. Output: ${answer}`,
    };
  },
};
