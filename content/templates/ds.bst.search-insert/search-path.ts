/**
 * Output questions on BST search paths and where a new key is attached. Keys are inserted into an array-based BST
 * (children of i at 2i + 1 / 2i + 2). search(x) prints the keys it visits and whether x is found; inserting y
 * reports the parent key and the side (L/R) y attaches to. Wrong options are executed mutations: left and right
 * swapped in the search, the search not stopping at a match, and the new key attached under the root.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, bstArray, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "swapped" | "noStop" | "rootChild";
type P = { t: number[]; x: number; y: number };

function program(lang: Lang, p: P, m: Mut): string {
  const L = m === "swapped" ? "2 * i + 2" : "2 * i + 1";
  const R = m === "swapped" ? "2 * i + 1" : "2 * i + 2";
  if (lang === "python") {
    return [
      `t = [${p.t.join(", ")}]`,
      "ok = lambda i: i < len(t) and t[i] != -1",
      "def search(x):",
      "    i, path = 0, []",
      "    while ok(i):",
      "        path.append(t[i])",
      `        if t[i] == x${m === "noStop" ? " and False" : ""}:`,
      "            return path, True",
      `        i = ${L} if x < t[i] else ${R}`,
      "    return path, x in path",
      "def parent_of(y):",
      "    i, par, side = 0, None, ''",
      "    while ok(i):",
      "        par = t[i]",
      `        i, side = (2 * i + 1, "L") if y < t[i] else (2 * i + 2, "R")`,
      ...(m === "rootChild" ? ["        break"] : []),
      "    return par, side",
      `path, found = search(${p.x})`,
      `par, side = parent_of(${p.y})`,
      'print(",".join(map(str, path)), found, str(par) + side)',
    ].join("\n");
  }
  const java = lang === "java";
  const n = p.t.length;
  const st = java ? "    static " : "";
  const ind = java ? "    " : "";
  const app = java ? 'path.append(path.length() > 0 ? "," : "").append(t[i]);' : 'path += (path.empty() ? "" : ",") + std::to_string(t[i]);';
  const helper = [
    java ? `    static int[] t = {${p.t.join(", ")}};` : `int t[] = {${p.t.join(", ")}};`,
    `${st}${java ? "boolean" : "bool"} ok(int i) { return i < ${n} && t[i] != -1; }`,
    java ? "    static StringBuilder path = new StringBuilder();" : "std::string path;",
    `${st}${java ? "boolean" : "bool"} search(int x) {`,
    `${ind}    int i = 0;`,
    `${ind}    bool seen = false;`.replace("bool", java ? "boolean" : "bool"),
    `${ind}    while (ok(i)) { ${app} if (t[i] == x) { seen = true;${m === "noStop" ? "" : " return true;"} } i = x < t[i] ? ${L} : ${R}; }`,
    `${ind}    return seen;`,
    `${ind}}`,
  ].join("\n");
  const lines = [
    `${java ? "boolean" : "bool"} found = search(${p.x});`,
    `int i = 0, par = -1; char side = '?';`,
    `while (ok(i)) { par = t[i]; if (${p.y} < t[i]) { side = 'L'; i = 2 * i + 1; } else { side = 'R'; i = 2 * i + 2; }${m === "rootChild" ? " break;" : ""} }`,
    java ? `System.out.println(path + " " + (found ? "True" : "False") + " " + par + side);` : `std::cout << path << " " << (found ? "True" : "False") << " " << par << side << std::endl;`,
  ];
  return java ? javaProg(lines, helper) : cppProg(lines, helper, "#include <iostream>\n#include <string>");
}

export const template: Template = {
  id: "tpl-bst-search-path",
  version: "1",
  nodeIds: ["ds.bst.search-insert"],
  type: "output",
  subconcepts: ["bst-search-path", "bst-insert", "bst-property"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 3967);
    const difficulty = difficultyOf(seed);
    const n = { easy: 6, medium: 7, hard: 8, exam_plus: 9 }[difficulty];
    const vals = r.shuffle(Array.from({ length: 40 }, (_, k) => k + 1)).slice(0, n);
    const t = bstArray(vals, 4);
    if (!t) return null;
    const present = t.filter((v) => v !== -1);
    const okI = (i: number) => i < t.length && t[i] !== -1;
    const deep = present.filter((v) => { const i = t.indexOf(v); return i >= 1 && (okI(2 * i + 1) || okI(2 * i + 2)); }); // internal, not the root
    if (!deep.length) return null;
    const x = r.pick(deep);
    let y = r.int(1, 41);
    while (present.includes(y)) y = (y % 41) + 1;
    let at = 0, par = -1;
    while (okI(at)) { par = at; at = y < t[at] ? 2 * at + 1 : 2 * at + 2; }
    if (par <= 0) return null; // the new key must attach below the root
    const p: P = { t, x, y };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["x < t[i]", "bst-search-path"], ["y < t[i]", "bst-insert"], [`${y} < t[i]`, "bst-insert"], ["t[i] == x", "bst-property"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `A BST is stored level by level as t = [${t.join(", ")}] (children of i at 2i + 1 and 2i + 2; -1 = empty). The program prints the keys visited while searching for ${x} and whether it was found, then the key under which ${y} would be inserted and the side (L or R). What is printed?`,
      difficulty,
      watchedVars: ["i", "path"],
      code,
      lineTags,
      mutations: [
        { tag: "bst-direction-swapped", whyWrong: "This output searches RIGHT for smaller keys. In a BST smaller keys are in the left subtree.", code: mut("swapped") },
        { tag: "bst-search-no-stop", whyWrong: "This output keeps walking after reaching the key. A search stops as soon as the current key equals the one sought.", code: mut("noStop") },
        { tag: "bst-insert-link-dropped", whyWrong: "This output attaches the new key directly under the root. Insertion walks down (left if smaller, right otherwise) until it finds an empty child slot, possibly several levels deep.", code: mut("rootChild") },
      ],
      explain: (answer) => `The search compares at each node and goes left for smaller, right for larger, stopping at ${x}. Inserting ${y} follows the same rule to the first empty slot. Output: ${answer}`,
    };
  },
};
