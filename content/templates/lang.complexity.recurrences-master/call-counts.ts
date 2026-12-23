/**
 * Complexity questions comparing two recurrences by counting calls: g(n) = g(n − 1) + g(n − 1) (subtract: T(n) =
 * 2T(n − 1) + 1, exponential) and h(n) = h(n / 2) + h(n / 2) (divide: T(n) = 2T(n/2) + 1, linear), both stopping
 * at n <= 1. The program prints the call counts for the same n. Wrong options are executed mutations: the
 * subtract recurrence treated like the divide one (Master theorem applied to n − 1), one recursive call each, and
 * only the base-case calls counted.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "subAsDiv" | "oneCall" | "leavesOnly";
type P = { n: number };

function program(lang: Lang, p: P, m: Mut): string {
  const gArg = m === "subAsDiv" ? "n / 2" : "n - 1";
  const twice = (f: string, arg: string) => (m === "oneCall" ? `${f}(${arg})` : `${f}(${arg}); ${f}(${arg})`);
  const countTop = m === "leavesOnly" ? "" : "c++;";
  const countLeaf = m === "leavesOnly" ? "c++; " : "";
  if (lang === "python") {
    const pyTwice = (f: string, arg: string) => (m === "oneCall" ? [`    ${f}(${arg})`] : [`    ${f}(${arg})`, `    ${f}(${arg})`]);
    const fn = (f: string, cnt: string, arg: string) => [
      `def ${f}(n):`,
      `    global ${cnt}`,
      ...(m === "leavesOnly" ? [] : [`    ${cnt} += 1`]),
      "    if n <= 1:",
      ...(m === "leavesOnly" ? [`        ${cnt} += 1`] : []),
      "        return",
      ...pyTwice(f, arg.replace("/", "//")),
    ];
    return ["cg = ch = 0", ...fn("g", "cg", gArg), ...fn("h", "ch", "n / 2"), `g(${p.n})`, `h(${p.n})`, 'print(f"subtract={cg} halve={ch}")'].join("\n");
  }
  const java = lang === "java";
  const st = java ? "    static " : "";
  const ind = java ? "    " : "";
  const fn = (f: string, cnt: string, arg: string) => `${st}void ${f}(long n) { ${countTop.replace("c", cnt)} if (n <= 1) { ${countLeaf.replace("c", cnt)}return; } ${twice(f, arg)}; }`;
  const helper = [`${st}long cg = 0, ch = 0;`, fn("g", "cg", gArg), fn("h", "ch", "n / 2")].join("\n");
  void ind;
  const lines = [`g(${p.n});`, `h(${p.n});`, java ? 'System.out.println("subtract=" + cg + " halve=" + ch);' : 'std::cout << "subtract=" << cg << " halve=" << ch << std::endl;'];
  return java ? javaProg(lines, helper) : cppProg(lines, helper);
}

export const template: Template = {
  id: "tpl-recurrence-call-counts",
  version: "1",
  nodeIds: ["lang.complexity.recurrences-master"],
  type: "complexity",
  subconcepts: ["write-recurrence", "common-recurrences", "recursion-tree-method"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 9103);
    const difficulty = difficultyOf(seed);
    const n = r.pick({ easy: [4, 5, 6], medium: [6, 7, 8], hard: [8, 10, 12], exam_plus: [12, 14, 16] }[difficulty]);
    const p: P = { n };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["g(n - 1)", "write-recurrence"], ["h(n // 2)", "common-recurrences"], ["h(n / 2)", "common-recurrences"], ["+= 1", "recursion-tree-method"], ["++", "recursion-tree-method"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `g(n) calls g(n − 1) twice and h(n) calls h(n / 2) twice (integer division); both stop at n <= 1, and every call is counted. The program runs g(${n}) and h(${n}) and prints the two call counts. What is printed?`,
      difficulty,
      watchedVars: ["n", "cg", "ch"],
      code,
      lineTags,
      mutations: [
        { tag: "master-on-subtract", whyWrong: "This output treats g like h, as if the Master theorem applied to n − 1. Shrinking by 1 each time doubles the calls on every one of ~n levels: about 2^n calls.", code: mut("subAsDiv") },
        { tag: "recurrence-misread", whyWrong: "This output follows one recursive call per level. Each function calls itself TWICE, so the recursion tree branches.", code: mut("oneCall") },
        { tag: "recursion-tree-leaves-only", whyWrong: "This output counts only the base-case calls (the leaves). Every call, internal ones included, is counted.", code: mut("leavesOnly") },
      ],
      explain: (answer) => `g's recursion tree is a full binary tree of depth ${n - 1}: 2^${n} − 1 calls (exponential). h halves n, so its tree has about 2n − 1 nodes (linear). Output: ${answer}`,
    };
  },
};
