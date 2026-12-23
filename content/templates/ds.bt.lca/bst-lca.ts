/**
 * Output questions on the lowest common ancestor in a BST (level-order array, children of i at 2i + 1 / 2i + 2):
 * from the root, go left while both values are smaller, right while both are larger, else stop — the stop node
 * is the LCA, including when it equals one of the two values. Three pairs are queried.
 * Wrong options are executed mutations: <= / >= in the descent (moves past a node that is one of the pair),
 * following only the first value (ends at that value), and the directions swapped (runs off the tree, -1).
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, bstArray, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "nonStrict" | "firstOnly" | "swapped";
type P = { t: number[]; pairs: [number, number][] };

function program(lang: Lang, p: P, m: Mut): string {
  const lt = m === "nonStrict" ? "<=" : "<";
  const gt = m === "nonStrict" ? ">=" : ">";
  const goLeft = m === "firstOnly" ? `a ${lt} t[i]` : `a ${lt} t[i] && b ${lt} t[i]`;
  const goRight = m === "firstOnly" ? `a ${gt} t[i]` : `a ${gt} t[i] && b ${gt} t[i]`;
  const [L, R] = m === "swapped" ? ["2 * i + 2", "2 * i + 1"] : ["2 * i + 1", "2 * i + 2"];
  if (lang === "python") {
    const py = (s: string) => s.replace(/&&/g, "and");
    return [
      `t = [${p.t.join(", ")}]`,
      "def lca(a, b):",
      "    i = 0",
      "    while i < len(t) and t[i] != -1:",
      `        if ${py(goLeft)}:`,
      `            i = ${L}`,
      `        elif ${py(goRight)}:`,
      `            i = ${R}`,
      "        else:",
      "            return t[i]",
      "    return -1",
      `print(${p.pairs.map(([a, b]) => `lca(${a}, ${b})`).join(", ")})`,
    ].join("\n");
  }
  const java = lang === "java";
  const n = p.t.length;
  const helper = [
    java ? `    static int[] t = {${p.t.join(", ")}};` : `int t[] = {${p.t.join(", ")}};`,
    `${java ? "    static " : ""}int lca(int a, int b) {`,
    `${java ? "    " : ""}    int i = 0;`,
    `${java ? "    " : ""}    while (i < ${n} && t[i] != -1) {`,
    `${java ? "    " : ""}        if (${goLeft}) i = ${L};`,
    `${java ? "    " : ""}        else if (${goRight}) i = ${R};`,
    `${java ? "    " : ""}        else return t[i];`,
    `${java ? "    " : ""}    }`,
    `${java ? "    " : ""}    return -1;`,
    `${java ? "    " : ""}}`,
  ].join("\n");
  const call = p.pairs.map(([a, b]) => `lca(${a}, ${b})`);
  const lines = [java ? `System.out.println(${call.join(' + " " + ')});` : `std::cout << ${call.join(' << " " << ')} << std::endl;`];
  return java ? javaProg(lines, helper) : cppProg(lines, helper);
}

export const template: Template = {
  id: "tpl-bst-lca",
  version: "1",
  nodeIds: ["ds.bt.lca"],
  type: "output",
  subconcepts: ["lca-bst", "ancestor-path"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 5851);
    const difficulty = difficultyOf(seed);
    const n = { easy: 6, medium: 7, hard: 8, exam_plus: 9 }[difficulty];
    const vals = r.shuffle(Array.from({ length: 50 }, (_, x) => x + 1)).slice(0, n);
    const t = bstArray(vals, 4);
    if (!t) return null;
    const ok = (i: number) => i < t.length && t[i] !== -1;
    const present = t.filter((v) => v !== -1);
    // one pair where one value is an ancestor of the other, two random pairs
    const desc = (i: number): number[] => (ok(i) ? [t[i], ...desc(2 * i + 1), ...desc(2 * i + 2)] : []);
    const anc = [...t.keys()].filter((i) => ok(i) && (ok(2 * i + 1) || ok(2 * i + 2)) && i > 0);
    if (!anc.length) return null;
    const ai = r.pick(anc);
    const below = desc(ai).slice(1);
    const pairs: [number, number][] = [[t[ai], r.pick(below)]];
    for (let k = 0; k < 2; k++) { const [a, b] = r.shuffle(present).slice(0, 2); pairs.push([a, b]); }
    const p: P = { t, pairs: r.shuffle(pairs) };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["a < t[i]", "lca-bst"], ["return t[i]", "ancestor-path"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `A BST is stored level by level as t = [${t.join(", ")}] (children of i at 2i + 1 and 2i + 2; -1 = empty). lca(a, b) walks down from the root: left while both are smaller, right while both are larger, otherwise it returns the current value. What does the program print for ${p.pairs.map(([a, b]) => `lca(${a}, ${b})`).join(", ")}?`,
      difficulty,
      watchedVars: ["i", "a", "b"],
      code,
      lineTags,
      mutations: [
        { tag: "lca-self-ancestor", whyWrong: "This output keeps descending when the current node EQUALS one of the two values. A node is its own ancestor, so if a is above b the LCA is a.", code: mut("nonStrict") },
        { tag: "lca-deepest-common-miss", whyWrong: "This output follows only the first value, so it walks all the way down to it. The walk must stop where the two values go different ways.", code: mut("firstOnly") },
        { tag: "bst-bounds-swapped", whyWrong: "This output goes RIGHT for smaller values and LEFT for larger ones. In a BST smaller keys are in the left subtree.", code: mut("swapped") },
      ],
      explain: (answer) => `The LCA is the first node on the path from the root whose value lies between the two (inclusive). Output: ${answer}`,
    };
  },
};
