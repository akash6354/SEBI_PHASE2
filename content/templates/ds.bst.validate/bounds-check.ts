/**
 * Output questions on validating a BST stored as a level-order array (children of i at 2i + 1 / 2i + 2, -1
 * empty) with min/max bounds: every node must lie strictly inside (lo, hi); the left child narrows hi to the
 * node's value, the right child narrows lo. Several trees are checked: a real BST, one broken only against an
 * ANCESTOR (every parent-child pair looks fine), and one broken locally.
 * Wrong options are executed mutations: a parent-child-only check, the bounds swapped, and bounds that are
 * never narrowed.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, bstArray, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "local" | "swapped" | "noNarrow";
type P = { trees: number[][] };

function program(lang: Lang, p: P, m: Mut): string {
  const left = m === "swapped" ? "lo, v" : m === "noNarrow" ? "lo, hi" : "lo, v";
  const right = m === "swapped" ? "v, hi" : m === "noNarrow" ? "lo, hi" : "v, hi";
  // swapped: the left child gets the LOWER bound v (lo = v) and the right the upper bound (hi = v)
  const lArgs = m === "swapped" ? "v, hi" : left;
  const rArgs = m === "swapped" ? "lo, v" : right;
  if (lang === "python") {
    const body = m === "local"
      ? ["    l, r = 2 * i + 1, 2 * i + 2", "    if ok(t, l) and t[l] >= v or ok(t, r) and t[r] <= v:", "        return False", "    return valid(t, l, lo, hi) and valid(t, r, lo, hi)"]
      : ["    if not lo < v < hi:", "        return False", `    return valid(t, 2 * i + 1, ${lArgs}) and valid(t, 2 * i + 2, ${rArgs})`];
    return [
      `trees = [${p.trees.map((t) => `[${t.join(", ")}]`).join(", ")}]`,
      "ok = lambda t, i: i < len(t) and t[i] != -1",
      "def valid(t, i, lo, hi):",
      "    if not ok(t, i):",
      "        return True",
      "    v = t[i]",
      ...body,
      'print(" ".join("T" if valid(t, 0, -10**9, 10**9) else "F" for t in trees))',
    ].join("\n");
  }
  const java = lang === "java";
  const T = java ? "int[] t" : "const std::vector<int> &t";
  const len = java ? "t.length" : "(int) t.size()";
  const body = m === "local"
    ? ["    int l = 2 * i + 1, r = 2 * i + 2;", "    if ((ok(t, l) && t[l] >= v) || (ok(t, r) && t[r] <= v)) return false;", "    return valid(t, l, lo, hi) && valid(t, r, lo, hi);"]
    : ["    if (!(lo < v && v < hi)) return false;", `    return valid(t, 2 * i + 1, ${lArgs}) && valid(t, 2 * i + 2, ${rArgs});`];
  const ind = java ? "    " : "";
  const st = java ? "static " : "";
  const B = java ? "boolean" : "bool";
  const helper = [
    `${ind}${st}${B} ok(${T}, int i) { return i < ${len} && t[i] != -1; }`,
    `${ind}${st}${B} valid(${T}, int i, int lo, int hi) {`,
    `${ind}    if (!ok(t, i)) return true;`,
    `${ind}    int v = t[i];`,
    ...body.map((l) => ind + l),
    `${ind}}`,
  ].join("\n");
  const decl = p.trees.map((t, k) => (java ? `int[] t${k} = {${t.join(", ")}};` : `std::vector<int> t${k} = {${t.join(", ")}};`));
  const calls = p.trees.map((_, k) => `(valid(t${k}, 0, -1000000000, 1000000000) ? "T" : "F")`);
  const lines = [...decl, java ? `System.out.println(${calls.join(' + " " + ')});` : `std::cout << ${calls.join(' << " " << ')} << std::endl;`];
  return java ? javaProg(lines, helper) : cppProg(lines, helper, "#include <iostream>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-bst-bounds-check",
  version: "1",
  nodeIds: ["ds.bst.validate"],
  type: "output",
  subconcepts: ["validate-min-max-bounds", "validate-local-check-bug"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 6907);
    const difficulty = difficultyOf(seed);
    const n = { easy: 6, medium: 7, hard: 8, exam_plus: 9 }[difficulty];
    // root R, left child L, and index 4 (L's right child) holding a value between them; every other key lies
    // outside (L, R), so index 4 stays a leaf
    const R = r.int(25, 35), L = r.int(8, R - 8), m4 = r.int(L + 1, R - 1);
    const outside = r.shuffle([...Array.from({ length: L - 1 }, (_, k) => k + 1), ...Array.from({ length: 25 }, (_, k) => R + 1 + k)]).slice(0, n - 3);
    const good = bstArray([R, L, m4, ...outside], 3);
    if (!good) return null;
    const ok = (t: number[], i: number) => i < t.length && t[i] !== -1;
    // deep break: index 4 is the right child of the root's left child; give it a value above the root. Its
    // parent (index 1) is still smaller, so every parent-child pair looks fine, but the root's bound is broken.
    const deep = [...good];
    if (good[4] !== m4 || ok(good, 9) || ok(good, 10)) return null;
    let above = good[0] + 1 + r.int(0, 3);
    while (good.includes(above)) above++;
    deep[4] = above;
    // local break: swap a leaf's value with its parent's
    const local = [...good];
    const leafs = [...good.keys()].filter((i) => i > 0 && ok(good, i) && !ok(good, 2 * i + 1) && !ok(good, 2 * i + 2));
    const li = r.pick(leafs);
    const lp = (li - 1) >> 1;
    [local[li], local[lp]] = [local[lp], local[li]];
    const trees = r.shuffle([good, deep, local]);
    const p: P = { trees };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["lo < v", "validate-min-max-bounds"], ["2 * i + 1, lo, v", "validate-min-max-bounds"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Three binary trees are stored level by level (children of i at 2i + 1 and 2i + 2; -1 = empty): ${trees.map((t) => `[${t.join(", ")}]`).join(", ")}. valid(i, lo, hi) requires lo < t[i] < hi and passes (lo, t[i]) to the left child and (t[i], hi) to the right. The program prints T or F for each tree. What is printed?`,
      difficulty,
      watchedVars: ["lo", "hi", "v"],
      code,
      lineTags,
      mutations: [
        { tag: "bst-local-check-enough", whyWrong: "This output checks each node only against its own children. A value deep in the left subtree must also stay below every ancestor it sits left of, which only the bounds catch.", code: mut("local") },
        { tag: "bst-bounds-swapped", whyWrong: "This output gives the left child a LOWER bound of the node's value and the right child an upper bound. Left values must be smaller (hi = v), right values larger (lo = v).", code: mut("swapped") },
        { tag: "bst-bounds-not-narrowed", whyWrong: "This output passes the same (lo, hi) down unchanged, so nothing is ever compared with its ancestors and every tree passes.", code: mut("noNarrow") },
      ],
      explain: (answer) => `Each node must lie strictly between the bounds set by all its ancestors; the tree with a grandchild larger than the root fails even though every parent-child pair looks right. Output: ${answer}`,
    };
  },
};
