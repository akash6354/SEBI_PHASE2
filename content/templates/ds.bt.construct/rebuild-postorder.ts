/**
 * Trace questions on rebuilding a binary tree from POSTorder and inorder: the root is the LAST postorder value of
 * the range, its inorder position gives the left-subtree size k, the first k postorder values form the left
 * subtree. The program prints the preorder. Wrong options are executed mutations: the root taken from the FRONT
 * of the postorder range, the postorder simply reversed, and the root emitted between its subtrees (inorder).
 */
import { programTemplate } from "@/lib/templates/kit";

type P = { post: number[]; ino: number[] };

function program(_lang: string, p: P, mut: string | null): string {
  const root = mut === "rootFirst" ? "post[ps]" : "post[ps + n - 1]";
  const leftStart = mut === "rootFirst" ? "ps + 1" : "ps";
  const rightStart = mut === "rootFirst" ? "ps + 1 + k" : "ps + k";
  const emit = mut === "inorder"
    ? [`    build(${leftStart}, is_, k, out)`, "    out.append(r)", `    build(${rightStart}, is_ + k + 1, n - k - 1, out)`]
    : ["    out.append(r)", `    build(${leftStart}, is_, k, out)`, `    build(${rightStart}, is_ + k + 1, n - k - 1, out)`];
  return [
    `post = [${p.post.join(", ")}]`,
    `ino = [${p.ino.join(", ")}]`,
    "",
    "",
    "def build(ps, is_, n, out):",
    "    if n == 0:",
    "        return",
    `    r = ${root}`,
    mut === "rootFirst" ? "    k = max(0, min(ino.index(r) - is_, n - 1))" : "    k = ino.index(r, is_) - is_",
    ...emit,
    "",
    "",
    ...(mut === "reversePost" ? ["pre = post[::-1]"] : ["pre = []", "build(0, 0, len(post), pre)"]),
    'print(" ".join(map(str, pre)))',
  ].join("\n");
}

type T = { v: number; l: T | null; r: T | null };

export const template = programTemplate<P>({
  id: "tpl-post-in-to-pre",
  nodeIds: ["ds.bt.construct"],
  type: "trace",
  subconcepts: ["post-in-construct"],
  languages: ["python"],
  salt: 7177,
  build(r, difficulty) {
    const n = { easy: 5, medium: 6, hard: 7, exam_plus: 9 }[difficulty];
    const vals = r.shuffle(Array.from({ length: 40 }, (_, i) => i + 1)).slice(0, n);
    let root: T | null = null;
    for (const v of vals) {
      const node: T = { v, l: null, r: null };
      if (!root) { root = node; continue; }
      let cur: T = root;
      for (;;) {
        if (r.chance(0.5)) { if (!cur.l) { cur.l = node; break; } cur = cur.l; }
        else { if (!cur.r) { cur.r = node; break; } cur = cur.r; }
      }
    }
    const post: number[] = [], ino: number[] = [];
    const pw = (t: T | null) => { if (!t) return; pw(t.l); pw(t.r); post.push(t.v); };
    const iw = (t: T | null) => { if (!t) return; iw(t.l); ino.push(t.v); iw(t.r); };
    pw(root); iw(root);
    return { post, ino };
  },
  program,
  stem: (p) => `A binary tree with distinct values has postorder ${p.post.join(" ")} and inorder ${p.ino.join(" ")}. The program rebuilds it (root = LAST value of the postorder range; its inorder position splits the subtrees) and prints the preorder. What is printed?`,
  watchedVars: ["r", "k"],
  lineTags: [["post[ps + n - 1]", "post-in-construct"]],
  mutations: () => [
    { mut: "rootFirst", tag: "construct-root-wrong", whyWrong: "This output takes the root from the front of the postorder range. Postorder emits the root LAST, after both subtrees." },
    { mut: "reversePost", tag: "postorder-reverse-preorder", whyWrong: "This output reverses the postorder. That gives the preorder of the MIRRORED tree; the real preorder still visits the left subtree first." },
    { mut: "inorder", tag: "postorder-inorder-confused", whyWrong: "This output emits each root between its subtrees, which is inorder. Preorder emits the root before both subtrees." },
  ],
  explain: (_p, answer) => `The last postorder value of each range is that subtree's root; its inorder position gives the left size k, so the first k postorder values are the left subtree. Emitting root, left, right gives the preorder. Output: ${answer}`,
});
