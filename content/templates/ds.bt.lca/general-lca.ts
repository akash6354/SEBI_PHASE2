/**
 * Output questions on the lowest common ancestor in an ordinary binary tree (no ordering; level-order array,
 * children of i at 2i + 1 / 2i + 2, -1 = empty). lca(i) returns i if it holds p or q; otherwise it recurses into
 * both children: if both sides return something, i is the LCA; else it passes up whichever side found one. Wrong
 * options are executed mutations: the BST rule (compare values) used on a tree that is not a BST, a node equal to p
 * not returned early (so p's own descendants decide), and the left result always preferred.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "bstRule" | "noEarlyHit" | "leftFirst";
type P = { t: number[]; pairs: [number, number][] };

function program(lang: Lang, p: P, m: Mut): string {
  if (lang === "python") {
    const body = m === "bstRule"
      ? ["def lca(i, a, b):", "    while ok(i):", "        if a < t[i] and b < t[i]:", "            i = 2 * i + 1", "        elif a > t[i] and b > t[i]:", "            i = 2 * i + 2", "        else:", "            return t[i]", "    return -1"]
      : ["def lca(i, a, b):", "    if not ok(i):", "        return -1", ...(m === "noEarlyHit" ? [] : ["    if t[i] == a or t[i] == b:", "        return t[i]"]), "    L, R = lca(2 * i + 1, a, b), lca(2 * i + 2, a, b)", "    if L != -1 and R != -1:", "        return t[i]", ...(m === "noEarlyHit" ? ["    if L == -1 and R == -1 and t[i] in (a, b):", "        return t[i]"] : []), `    return ${m === "leftFirst" ? "L if L != -1 else (t[i] if R != -1 else -1)" : "L if L != -1 else R"}`];
    return [`t = [${p.t.join(", ")}]`, "ok = lambda i: i < len(t) and t[i] != -1", ...body, `print(${p.pairs.map(([a, b]) => `lca(0, ${a}, ${b})`).join(", ")})`].join("\n");
  }
  const java = lang === "java";
  const st = java ? "    static " : "";
  const n = p.t.length;
  const body = m === "bstRule"
    ? "while (ok(i)) { if (a < t[i] && b < t[i]) i = 2 * i + 1; else if (a > t[i] && b > t[i]) i = 2 * i + 2; else return t[i]; } return -1;"
    : `if (!ok(i)) return -1; ${m === "noEarlyHit" ? "" : "if (t[i] == a || t[i] == b) return t[i]; "}int L = lca(2 * i + 1, a, b), R = lca(2 * i + 2, a, b); if (L != -1 && R != -1) return t[i]; ${m === "noEarlyHit" ? "if (L == -1 && R == -1 && (t[i] == a || t[i] == b)) return t[i]; " : ""}return ${m === "leftFirst" ? "L != -1 ? L : (R != -1 ? t[i] : -1)" : "L != -1 ? L : R"};`;
  const helper = [
    java ? `    static int[] t = {${p.t.join(", ")}};` : `int t[] = {${p.t.join(", ")}};`,
    `${st}${java ? "boolean" : "bool"} ok(int i) { return i < ${n} && t[i] != -1; }`,
    `${st}int lca(int i, int a, int b) { ${body} }`,
  ].join("\n");
  const calls = p.pairs.map(([a, b]) => `lca(0, ${a}, ${b})`);
  const lines = [java ? `System.out.println(${calls.join(' + " " + ')});` : `std::cout << ${calls.join(' << " " << ')} << std::endl;`];
  return java ? javaProg(lines, helper) : cppProg(lines, helper);
}

export const template: Template = {
  id: "tpl-general-lca",
  version: "1",
  nodeIds: ["ds.bt.lca"],
  type: "output",
  subconcepts: ["lca-binary-tree", "ancestor-path"],
  languages: LANGS3,
  seeds: 100, // the distinct-mutants filter keeps about half of the seeds
  generate(seed) {
    const r = prng(seed + 4451);
    const difficulty = difficultyOf(seed);
    const size = { easy: 7, medium: 9, hard: 11, exam_plus: 13 }[difficulty];
    const labels = r.shuffle(Array.from({ length: 50 }, (_, x) => x + 1));
    const t: number[] = [];
    for (let i = 0; i < size; i++) t.push(i === 0 || (t[(i - 1) >> 1] !== -1 && r.chance(0.8)) ? labels[i] : -1);
    const okI = (i: number) => i < t.length && t[i] !== -1;
    const present = t.filter((v) => v !== -1);
    if (present.length < 6) return null;
    const pairs: [number, number][] = [];
    // one ancestor pair, two others
    const inner = [...t.keys()].filter((i) => i > 0 && okI(i) && (okI(2 * i + 1) || okI(2 * i + 2)));
    if (!inner.length) return null;
    const ai = r.pick(inner), desc = [2 * ai + 1, 2 * ai + 2].filter(okI);
    pairs.push([t[ai], t[r.pick(desc)]]);
    for (let k = 0; k < 2; k++) { const [a, b] = r.shuffle(present).slice(0, 2); pairs.push([a, b]); }
    const p: P = { t, pairs: r.shuffle(pairs) };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["L != -1 and R != -1", "lca-binary-tree"], ["L != -1 && R != -1", "lca-binary-tree"], ["t[i] == a", "ancestor-path"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `An ordinary binary tree (not a BST) is stored level by level as t = [${t.join(", ")}] (children of i at 2i + 1 and 2i + 2; -1 = empty). lca returns the current value if it equals either key; otherwise it searches both children and returns the current value when both sides found something, else whichever side did. What does the program print for ${p.pairs.map(([a, b]) => `lca(${a}, ${b})`).join(", ")}?`,
      difficulty,
      watchedVars: ["i", "L", "R"],
      code,
      lineTags,
      mutations: [
        { tag: "bst-inorder-sorted-assumed", whyWrong: "This output walks down by comparing values, which only works in a BST. In an ordinary tree the keys can be anywhere, so both subtrees must be searched.", code: mut("bstRule") },
        { tag: "lca-self-ancestor", whyWrong: "This output does not stop at a node equal to one of the keys. If p is an ancestor of q, p itself is the LCA.", code: mut("noEarlyHit") },
        { tag: "lca-deepest-common-miss", whyWrong: "This output passes up only the left result and turns a right-only find into the current node. Whatever side found a key must be passed up unchanged.", code: mut("leftFirst") },
      ],
      explain: (answer) => `The LCA is where the paths from the root to the two keys split (or the key itself when one is an ancestor of the other). Output: ${answer}`,
    };
  },
};
