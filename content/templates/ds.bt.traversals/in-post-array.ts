/**
 * Output questions on recursive inorder and postorder of a tree stored level by level (children of i at 2i + 1 and
 * 2i + 2, -1 = empty). Wrong options are executed mutations: inorder visiting right before left (reverse sorted
 * order for a BST), postorder emitting the node before its children (preorder), and postorder visiting the right
 * subtree first.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, bstArray, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "inRightFirst" | "postAsPre" | "postRightFirst";
type P = { t: number[] };

function program(lang: Lang, p: P, m: Mut): string {
  const [il, ir] = m === "inRightFirst" ? ["2 * i + 2", "2 * i + 1"] : ["2 * i + 1", "2 * i + 2"];
  const [pl, pr] = m === "postRightFirst" ? ["2 * i + 2", "2 * i + 1"] : ["2 * i + 1", "2 * i + 2"];
  const pre = m === "postAsPre";
  if (lang === "python") {
    return [
      `t = [${p.t.join(", ")}]`,
      "ok = lambda i: i < len(t) and t[i] != -1",
      "def ino(i):",
      `    return ino(${il}) + [t[i]] + ino(${ir}) if ok(i) else []`,
      "def post(i):",
      `    return (${pre ? `[t[i]] + post(${pl}) + post(${pr})` : `post(${pl}) + post(${pr}) + [t[i]]`}) if ok(i) else []`,
      'print(" ".join(map(str, ino(0))), "|", " ".join(map(str, post(0))))',
    ].join("\n");
  }
  const java = lang === "java";
  const n = p.t.length;
  const st = java ? "    static " : "";
  const S = java ? "StringBuilder" : "std::string &";
  const add = java ? 's.append(t[i]).append(" ");' : 's += std::to_string(t[i]) + " ";';
  const helper = [
    java ? `    static int[] t = {${p.t.join(", ")}};` : `int t[] = {${p.t.join(", ")}};`,
    `${st}${java ? "boolean" : "bool"} ok(int i) { return i < ${n} && t[i] != -1; }`,
    `${st}void ino(int i, ${S} s) { if (!ok(i)) return; ino(${il}, s); ${add} ino(${ir}, s); }`,
    `${st}void post(int i, ${S} s) { if (!ok(i)) return; ${pre ? add : ""} post(${pl}, s); post(${pr}, s); ${pre ? "" : add} }`,
  ].join("\n");
  const lines = [java ? "StringBuilder a = new StringBuilder(), b = new StringBuilder();" : "std::string a, b;", "ino(0, a); post(0, b);", java ? 'System.out.println(a + "| " + b.toString().trim());' : 'std::cout << a << "| " << b.substr(0, b.size() - 1) << std::endl;'];
  return java ? javaProg(lines, helper) : cppProg(lines, helper, "#include <iostream>\n#include <string>");
}

export const template: Template = {
  id: "tpl-in-post-array",
  version: "1",
  nodeIds: ["ds.bt.traversals"],
  type: "output",
  subconcepts: ["inorder", "postorder"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 1381);
    const difficulty = difficultyOf(seed);
    const n = { easy: 5, medium: 6, hard: 7, exam_plus: 8 }[difficulty];
    const vals = r.shuffle(Array.from({ length: 40 }, (_, k) => k + 1)).slice(0, n);
    const t0 = bstArray(vals, 3);
    if (!t0) return null;
    // relabel so the inorder is not simply sorted
    const labels = r.shuffle(Array.from({ length: 40 }, (_, k) => k + 1)).slice(0, n);
    const sorted = t0.filter((v) => v !== -1).sort((a, b) => a - b);
    const t = t0.map((v) => (v === -1 ? -1 : labels[sorted.indexOf(v)]));
    const p: P = { t };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["def ino", "inorder"], ["void ino", "inorder"], ["def post", "postorder"], ["void post", "postorder"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `A binary tree is stored level by level as t = [${t.join(", ")}] (children of i at 2i + 1 and 2i + 2; -1 = empty). The program prints its inorder, then "|", then its postorder. What is printed?`,
      difficulty,
      watchedVars: ["i"],
      code,
      lineTags,
      mutations: [
        { tag: "wrong-traversal-order", whyWrong: "This inorder visits the right subtree before the left. Inorder is left, node, right.", code: mut("inRightFirst") },
        { tag: "traversal-print-position-confused", whyWrong: "This postorder emits each node before its children, which is preorder. Postorder emits a node only after both subtrees.", code: mut("postAsPre") },
        { tag: "mirror-confused", whyWrong: "This postorder visits the right subtree first (the mirrored tree's order). Postorder is left, right, node.", code: mut("postRightFirst") },
      ],
      explain: (answer) => `Inorder: left subtree, node, right subtree. Postorder: left, right, then the node. Output: ${answer}`,
    };
  },
};
