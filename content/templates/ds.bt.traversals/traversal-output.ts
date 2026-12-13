/**
 * Random binary-tree shapes (not BSTs) with distinct keys; the program prints one traversal (pre, in or post,
 * chosen by the seed). Wrong options are the outputs of the two other traversals and of the same traversal with
 * the recursive calls swapped (right subtree first).
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Kind = "pre" | "in" | "post";
type Tree = { k: number; l: Tree | null; r: Tree | null };
type Mut = { kind: Kind; mirror: boolean };

function build(r: ReturnType<typeof prng>, keys: number[]): Tree | null {
  // random shape: attach each key under a random existing node's free slot
  if (keys.length === 0) return null;
  const root: Tree = { k: keys[0], l: null, r: null };
  const nodes = [root];
  for (const k of keys.slice(1)) {
    const free = nodes.flatMap((n) => [...(n.l ? [] : [[n, "l"] as const]), ...(n.r ? [] : [[n, "r"] as const])]);
    const [parent, side] = r.pick(free);
    const child: Tree = { k, l: null, r: null };
    parent[side] = child;
    nodes.push(child);
  }
  return root;
}

function order(t: Tree | null, m: Mut): number[] {
  if (!t) return [];
  const [a, b] = m.mirror ? [t.r, t.l] : [t.l, t.r];
  const A = order(a, m), B = order(b, m);
  return m.kind === "pre" ? [t.k, ...A, ...B] : m.kind === "in" ? [...A, t.k, ...B] : [...A, ...B, t.k];
}

function describe(t: Tree): string {
  const parts: string[] = [];
  const walk = (n: Tree) => {
    if (n.l && n.r) parts.push(`${n.k} has children ${n.l.k} (left) and ${n.r.k} (right)`);
    else if (n.l) parts.push(`${n.k} has only a left child ${n.l.k}`);
    else if (n.r) parts.push(`${n.k} has only a right child ${n.r.k}`);
    if (n.l) walk(n.l);
    if (n.r) walk(n.r);
  };
  walk(t);
  return parts.join("; ");
}

const py = (t: Tree | null): string => (!t ? "None" : !t.l && !t.r ? `Node(${t.k})` : `Node(${t.k}, ${py(t.l)}, ${py(t.r)})`);
const java = (t: Tree | null): string => (!t ? "null" : `new Node(${t.k}, ${java(t.l)}, ${java(t.r)})`);
const c = (t: Tree | null): string => (!t ? "NULL" : `mk(${t.k}, ${c(t.l)}, ${c(t.r)})`);
const cpp = (t: Tree | null): string => (!t ? "nullptr" : !t.l && !t.r ? `mk(${t.k})` : `mk(${t.k}, ${cpp(t.l)}, ${cpp(t.r)})`);

function seq(lang: Lang, m: Mut): string[] {
  const visit = lang === "python" ? "out.append(n.key)" : lang === "java" ? "sb.append(n.key).append(' ');" : "visit(n);";
  const L = lang === "python" ? "walk(n.left)" : lang === "java" ? "walk(n.left);" : "walk(n->left);";
  const R = lang === "python" ? "walk(n.right)" : lang === "java" ? "walk(n.right);" : "walk(n->right);";
  const [a, b] = m.mirror ? [R, L] : [L, R];
  return m.kind === "pre" ? [visit, a, b] : m.kind === "in" ? [a, visit, b] : [a, b, visit];
}

function program(lang: Lang, t: Tree, m: Mut): string {
  const s = seq(lang, m);
  if (lang === "python") {
    return ["class Node:", "    def __init__(self, key, left=None, right=None):", "        self.key, self.left, self.right = key, left, right", "",
      "out = []", "def walk(n):", "    if n is None:", "        return", ...s.map((x) => "    " + x), "", `walk(${py(t)})`, "print(*out)"].join("\n");
  }
  if (lang === "java") {
    return ["public class Main {", "    static class Node {", "        int key; Node left, right;", "        Node(int k, Node l, Node r) { key = k; left = l; right = r; }", "    }",
      "    static StringBuilder sb = new StringBuilder();", "    static void walk(Node n) {", "        if (n == null) return;", ...s.map((x) => "        " + x), "    }",
      "    public static void main(String[] args) {", `        walk(${java(t)});`, "        System.out.println(sb.toString().trim());", "    }", "}"].join("\n");
  }
  if (lang === "cpp") {
    return ["#include <deque>", "#include <iostream>", "struct Node { int key; Node *left, *right; };", "std::deque<Node> pool;  // owns the nodes; deque keeps their addresses stable", "bool first = true;",
      "Node *mk(int k, Node *l = nullptr, Node *r = nullptr) {", "    pool.push_back({k, l, r});", "    return &pool.back();", "}",
      "void visit(const Node *n) {", "    std::cout << (first ? \"\" : \" \") << n->key;", "    first = false;", "}",
      "void walk(const Node *n) {", "    if (n == nullptr) return;", ...s.map((x) => "    " + x), "}",
      "int main() {", `    walk(${cpp(t)});`, "    std::cout << std::endl;", "    return 0;", "}"].join("\n");
  }
  return ["#include <stdio.h>", "struct node { int key; struct node *left, *right; };", "static struct node pool[32];", "static int used = 0, first = 1;",
    "struct node *mk(int k, struct node *l, struct node *r) {", "    struct node *n = &pool[used++];", "    n->key = k; n->left = l; n->right = r;", "    return n;", "}",
    "void visit(const struct node *n) {", "    printf(first ? \"%d\" : \" %d\", n->key);", "    first = 0;", "}",
    "void walk(const struct node *n) {", "    if (n == NULL) return;", ...s.map((x) => "    " + x), "}",
    "int main(void) {", `    walk(${c(t)});`, "    printf(\"\\n\");", "    return 0;", "}"].join("\n");
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];
const NAME: Record<Kind, string> = { pre: "preorder", in: "inorder", post: "postorder" };

export const template: Template = {
  id: "tpl-bt-traversal",
  version: "1",
  nodeIds: ["ds.bt.traversals"],
  type: "output",
  subconcepts: ["preorder", "inorder", "postorder", "traversal-print-position"],
  languages: LANGS,
  seeds: 240,
  generate(seed) {
    const r = prng(seed + 97531);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const n = { easy: 5, medium: 6, hard: 7, exam_plus: r.int(8, 9) }[difficulty];
    const keys = r.shuffle(Array.from({ length: 30 }, (_, i) => i + 1)).slice(0, n);
    const t = build(r, keys);
    if (!t) return null;
    const kind: Kind = (["pre", "in", "post"] as const)[Math.floor(seed / 4) % 3];
    const right = order(t, { kind, mirror: false }).join(" ");
    const muts: Mut[] = [...(["pre", "in", "post"] as const).filter((k) => k !== kind).map((k) => ({ kind: k, mirror: false })), { kind, mirror: true }];
    const outs = new Set(muts.map((m) => order(t, m).join(" ")).filter((o) => o !== right));
    if (outs.size < 3) return null;
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, t, { kind, mirror: false });
      lineTags[l] = tagLines(code[l]!, [["out.append", "traversal-print-position"], ["sb.append(n.key)", "traversal-print-position"], ["    visit(n);", "traversal-print-position"]]);
    }
    return {
      params: { keys, kind },
      stem: `The tree: ${describe(t)}. The program prints a recursive traversal. What does it print?`,
      difficulty,
      watchedVars: ["out"],
      code,
      lineTags,
      mutations: muts.map((m) => ({
        tag: "wrong-traversal-order",
        whyWrong: m.mirror ? `This visits the RIGHT subtree before the left. The code calls the left subtree first (${NAME[kind]}).` : `That is the ${NAME[m.kind]} order. Look where the node is recorded relative to the two recursive calls: this code produces ${NAME[kind]}.`,
        code: Object.fromEntries(LANGS.map((l) => [l, program(l, t, m)])),
      })),
      explain: (answer) => `The node is recorded ${kind === "pre" ? "before both" : kind === "in" ? "between the" : "after both"} recursive calls, so this is ${NAME[kind]} (${kind === "pre" ? "node, left, right" : kind === "in" ? "left, node, right" : "left, right, node"}). Each subtree appears as one contiguous block: ${answer}`,
    };
  },
};
