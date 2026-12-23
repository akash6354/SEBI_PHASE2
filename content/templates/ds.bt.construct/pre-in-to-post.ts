/**
 * Output questions on rebuilding a binary tree from preorder + inorder (distinct values) and printing its
 * postorder: the first preorder value is the root; its position in the inorder range splits left and right;
 * the next leftSize preorder values belong to the left subtree. Postorder is emitted during the recursion.
 * Wrong options: executed mutations that emit the subtrees in mirrored order and that emit the root first
 * (preorder), plus the modelled belief that postorder is just the preorder reversed.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, bstArray, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "mirror" | "rootFirst" | "rootMiddle";
type P = { pre: number[]; ino: number[] };

function program(lang: Lang, p: P, m: Mut): string {
  const L = "build(ps + 1, is, k - 1)";
  const R = "build(ps + 1 + (k - is), k + 1, ie)";
  const order = m === "mirror" ? [R, L] : [L, R];
  if (lang === "python") {
    const emit = "out.append(root)";
    return [
      `pre, ino = [${p.pre.join(", ")}], [${p.ino.join(", ")}]`,
      "pos = {v: i for i, v in enumerate(ino)}",
      "out = []",
      "def build(ps, is_, ie):",
      "    if is_ > ie:",
      "        return",
      "    root = pre[ps]",
      "    k = pos[root]",
      ...(m === "rootFirst" ? [`    ${emit}`] : []),
      `    ${order[0].replace(/\bis\b/g, "is_")}`,
      ...(m === "rootMiddle" ? [`    ${emit}`] : []),
      `    ${order[1].replace(/\bis\b/g, "is_")}`,
      ...(m === "rootFirst" || m === "rootMiddle" ? [] : [`    ${emit}`]),
      "build(0, 0, len(ino) - 1)",
      'print(" ".join(map(str, out)))',
    ].join("\n");
  }
  const java = lang === "java";
  const n = p.pre.length;
  const emit = java ? "out.append(out.length() > 0 ? \" \" : \"\").append(root);" : "out += (out.empty() ? \"\" : \" \") + std::to_string(root);";
  const st = java ? "static " : "";
  const ind = java ? "    " : "";
  const helper = [
    java ? `${ind}static int[] pre = {${p.pre.join(", ")}}, ino = {${p.ino.join(", ")}};` : `int pre[] = {${p.pre.join(", ")}}, ino[] = {${p.ino.join(", ")}};`,
    java ? `${ind}static StringBuilder out = new StringBuilder();` : "std::string out;",
    `${ind}${st}int find(int v) { for (int i = 0; i < ${n}; i++) if (ino[i] == v) return i; return -1; }`,
    `${ind}${st}void build(int ps, int is, int ie) {`,
    `${ind}    if (is > ie) return;`,
    `${ind}    int root = pre[ps], k = find(root);`,
    ...(m === "rootFirst" ? [`${ind}    ${emit}`] : []),
    `${ind}    ${order[0]};`,
    ...(m === "rootMiddle" ? [`${ind}    ${emit}`] : []),
    `${ind}    ${order[1]};`,
    ...(m === "rootFirst" || m === "rootMiddle" ? [] : [`${ind}    ${emit}`]),
    `${ind}}`,
  ].join("\n");
  const lines = [`build(0, 0, ${n - 1});`, java ? "System.out.println(out);" : "std::cout << out << std::endl;"];
  return java ? javaProg(lines, helper) : cppProg(lines, helper, "#include <iostream>\n#include <string>");
}

export const template: Template = {
  id: "tpl-pre-in-to-post",
  version: "1",
  nodeIds: ["ds.bt.construct"],
  type: "output",
  subconcepts: ["pre-in-construct", "unique-reconstruction"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 7639);
    const difficulty = difficultyOf(seed);
    const n = { easy: 5, medium: 6, hard: 7, exam_plus: 8 }[difficulty];
    const t = bstArray(r.shuffle(Array.from({ length: 40 }, (_, x) => x + 1)).slice(0, n), 3);
    if (!t) return null;
    // relabel the BST's nodes with shuffled labels so the inorder is not simply sorted
    const labels = r.shuffle(Array.from({ length: 40 }, (_, x) => x + 1)).slice(0, n);
    const map = new Map<number, number>();
    [...t].filter((v) => v !== -1).sort((a, b) => a - b).forEach((v, i) => map.set(v, labels[i]));
    const tt = t.map((v) => (v === -1 ? -1 : map.get(v)!));
    const ok = (i: number) => i < tt.length && tt[i] !== -1;
    const pre: number[] = [], ino: number[] = [], post: number[] = [];
    const walk = (i: number) => { if (!ok(i)) return; pre.push(tt[i]); walk(2 * i + 1); ino.push(tt[i]); walk(2 * i + 2); post.push(tt[i]); };
    walk(0);
    const p: P = { pre, ino };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["root = pre[ps]", "pre-in-construct"], ["k - is", "pre-in-construct"], ["pos = {", "unique-reconstruction"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    void post;
    return {
      params: p,
      stem: `A binary tree with distinct values has preorder ${pre.join(" ")} and inorder ${ino.join(" ")}. The program rebuilds it recursively (root = next preorder value, split the inorder range at the root) and prints its postorder. What is printed?`,
      difficulty,
      watchedVars: ["ps", "k", "out"],
      code,
      lineTags,
      mutations: [
        { tag: "mirror-confused", whyWrong: "This output visits the right subtree before the left, giving the mirrored tree's postorder. Postorder is left, right, root.", code: mut("mirror") },
        { tag: "wrong-traversal-order", whyWrong: "This output prints each root before its subtrees, which is the preorder you started from. Postorder prints the root last.", code: mut("rootFirst") },
        { tag: "postorder-inorder-confused", whyWrong: "This output emits each root between its subtrees, which reproduces the inorder you started from. Postorder emits the root after both subtrees.", code: mut("rootMiddle") },
      ],
      explain: (answer) => `The root ${pre[0]} splits the inorder into left and right parts; recursing on each part and emitting the root after both gives the postorder. Output: ${answer}`,
    };
  },
};
