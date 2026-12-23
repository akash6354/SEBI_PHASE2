/**
 * Output questions on tree measures over a level-order array tree (children of i at 2i + 1 / 2i + 2, -1 empty):
 * height in EDGES (empty = -1), size, leaf count (no children at all), and diameter in edges (the longest path
 * may bend at any node, not only the root).
 * Wrong options are executed mutations: height counted in nodes, "leaf" tested with one missing child,
 * the diameter measured only through the root, and empty slots counted as nodes.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, bstArray, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "nodesHeight" | "leafOr" | "rootDiam" | "sizeEmpty";
type P = { t: number[] };

function program(lang: Lang, p: P, m: Mut): string {
  const hEmpty = m === "nodesHeight" ? "0" : "-1";
  const leaf = m === "leafOr" ? "!ok(l) || !ok(r)" : "!ok(l) && !ok(r)";
  const sizeEmpty = m === "sizeEmpty" ? "1" : "0";
  const diamUpdate = m === "rootDiam" ? "if (i == 0) best = Math.max(best, hl + hr + 2);" : "best = Math.max(best, hl + hr + 2);";
  if (lang === "python") {
    return [
      `t = [${p.t.join(", ")}]`,
      "ok = lambda i: i < len(t) and t[i] != -1",
      "best = 0",
      "def height(i):",
      "    global best",
      "    if not ok(i):",
      `        return ${hEmpty}`,
      "    hl, hr = height(2 * i + 1), height(2 * i + 2)",
      m === "rootDiam" ? "    if i == 0:\n        best = max(best, hl + hr + 2)" : "    best = max(best, hl + hr + 2)",
      "    return 1 + max(hl, hr)",
      "def size(i):",
      `    return 1 + size(2 * i + 1) + size(2 * i + 2) if ok(i) else ${sizeEmpty}`,
      "def leaves(i):",
      "    if not ok(i):",
      "        return 0",
      "    l, r = 2 * i + 1, 2 * i + 2",
      `    return 1 if ${leaf.replace(/!/g, "not ").replace("||", "or").replace("&&", "and")} else leaves(l) + leaves(r)`,
      "h = height(0)",
      'print(f"h={h} size={size(0)} leaves={leaves(0)} diam={best}")',
    ].join("\n");
  }
  const java = lang === "java";
  const n = p.t.length;
  const st = java ? "static " : "";
  const ind = java ? "    " : "";
  const helper = [
    java ? `${ind}static int[] t = {${p.t.join(", ")}};` : `int t[] = {${p.t.join(", ")}};`,
    `${ind}${st}int best = 0;`,
    `${ind}${st}${java ? "boolean" : "bool"} ok(int i) { return i < ${n} && t[i] != -1; }`,
    `${ind}${st}int height(int i) {`,
    `${ind}    if (!ok(i)) return ${hEmpty};`,
    `${ind}    int hl = height(2 * i + 1), hr = height(2 * i + 2);`,
    `${ind}    ${java ? diamUpdate : diamUpdate.replace(/Math\.max/g, "std::max")}`,
    `${ind}    return 1 + ${java ? "Math.max" : "std::max"}(hl, hr);`,
    `${ind}}`,
    `${ind}${st}int size(int i) { return ok(i) ? 1 + size(2 * i + 1) + size(2 * i + 2) : ${sizeEmpty}; }`,
    `${ind}${st}int leaves(int i) {`,
    `${ind}    if (!ok(i)) return 0;`,
    `${ind}    int l = 2 * i + 1, r = 2 * i + 2;`,
    `${ind}    return (${leaf}) ? 1 : leaves(l) + leaves(r);`,
    `${ind}}`,
  ].join("\n");
  const lines = [
    "int h = height(0);",
    java ? 'System.out.println("h=" + h + " size=" + size(0) + " leaves=" + leaves(0) + " diam=" + best);' : 'std::cout << "h=" << h << " size=" << size(0) << " leaves=" << leaves(0) << " diam=" << best << std::endl;',
  ];
  return java ? javaProg(lines, helper) : cppProg(lines, helper, "#include <algorithm>\n#include <iostream>");
}

export const template: Template = {
  id: "tpl-tree-measures",
  version: "1",
  nodeIds: ["ds.bt.measures"],
  type: "output",
  subconcepts: ["tree-height", "tree-size", "leaf-count", "diameter"],
  languages: LANGS3,
  seeds: 110, // about 40% of the seeds separate all four mutants
  generate(seed) {
    const r = prng(seed + 4643);
    const difficulty = difficultyOf(seed);
    const n = { easy: 5, medium: 7, hard: 8, exam_plus: 9 }[difficulty];
    const t = bstArray(r.shuffle(Array.from({ length: 50 }, (_, x) => x + 1)).slice(0, n), 4);
    if (!t) return null;
    const p: P = { t };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["return -1", "tree-height"], ["def size", "tree-size"], ["int size", "tree-size"], ["and not ok(r)", "leaf-count"], ["!ok(l) && !ok(r)", "leaf-count"], ["hl + hr + 2", "diameter"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `A binary tree is stored level by level as t = [${t.join(", ")}] (children of i at 2i + 1 and 2i + 2; -1 = empty). The program prints its height in edges (empty tree = -1), its number of nodes, its number of leaves, and its diameter in edges. What is printed?`,
      difficulty,
      watchedVars: ["hl", "hr", "best"],
      code,
      lineTags,
      mutations: [
        { tag: "height-convention-mixed", whyWrong: "This output counts height in NODES (empty tree = 0), which also lengthens the diameter. Here height counts edges, with an empty tree at -1.", code: mut("nodesHeight") },
        { tag: "leaf-count-wrong", whyWrong: "This output counts a node with ONE missing child as a leaf. A leaf has no children: both must be missing (and).", code: mut("leafOr") },
        { tag: "diameter-through-root", whyWrong: "This output measures the longest path only through the root. The longest path may bend at a deeper node.", code: mut("rootDiam") },
        { tag: "size-count-wrong", whyWrong: "This output counts each empty child slot as a node. An empty subtree has size 0.", code: mut("sizeEmpty") },
      ],
      explain: (answer) => `height = 1 + max(child heights) with an empty tree at -1; size adds 1 per node; a leaf has no children; at every node the path through it has length hl + hr + 2, and the diameter is the largest of these. Output: ${answer}`,
    };
  },
};
