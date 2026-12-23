/**
 * Output questions on counting the calls of a backtracking subset-sum search, with and without pruning.
 * go(i, sum) counts itself; it stops at sum == T (a solution), stops when sum > T (pruned), stops at i == n,
 * and otherwise branches include / exclude. Numbers are positive, so a sum above T can never come back down.
 * Wrong options are executed mutations: the pruning test removed, only leaves counted (i == n or a solution),
 * and pruning with >= (cutting off exact sums before they are recorded).
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "noPrune" | "leavesOnly" | "pruneGe";
type P = { xs: number[]; T: number };

function program(lang: Lang, p: P, m: Mut): string {
  const count = m === "leavesOnly" ? "" : "calls += 1";
  const pruneLine = m === "noPrune" ? null : m === "pruneGe" ? "sum >= T" : "sum > T";
  if (lang === "python") {
    return [
      `xs, T = [${p.xs.join(", ")}], ${p.T}`,
      "calls, found = 0, 0",
      "def go(i, s):",
      "    global calls, found",
      ...(count ? [`    ${count}`] : []),
      ...(pruneLine ? [`    if ${pruneLine.replace("sum", "s")}:`, "        return"] : []),
      "    if s == T:",
      ...(m === "leavesOnly" ? ["        calls += 1"] : []),
      "        found += 1",
      "        return",
      "    if i == len(xs):",
      ...(m === "leavesOnly" ? ["        calls += 1"] : []),
      "        return",
      "    go(i + 1, s + xs[i])",
      "    go(i + 1, s)",
      "go(0, 0)",
      'print(f"found={found} calls={calls}")',
    ].join("\n");
  }
  const java = lang === "java";
  const st = java ? "static " : "";
  const ind = java ? "    " : "";
  const helper = [
    java ? `${ind}static int[] xs = {${p.xs.join(", ")}};` : `int xs[] = {${p.xs.join(", ")}};`,
    `${ind}${st}int T = ${p.T}, calls = 0, found = 0;`,
    `${ind}${st}void go(int i, int sum) {`,
    ...(count ? [`${ind}    calls++;`] : []),
    ...(pruneLine ? [`${ind}    if (${pruneLine}) return;`] : []),
    `${ind}    if (sum == T) { ${m === "leavesOnly" ? "calls++; " : ""}found++; return; }`,
    `${ind}    if (i == ${p.xs.length}) { ${m === "leavesOnly" ? "calls++; " : ""}return; }`,
    `${ind}    go(i + 1, sum + xs[i]);`,
    `${ind}    go(i + 1, sum);`,
    `${ind}}`,
  ].join("\n");
  const lines = ["go(0, 0);", java ? 'System.out.println("found=" + found + " calls=" + calls);' : 'std::cout << "found=" << found << " calls=" << calls << std::endl;'];
  return java ? javaProg(lines, helper) : cppProg(lines, helper);
}

export const template: Template = {
  id: "tpl-subset-calls",
  version: "1",
  nodeIds: ["algo.bt.counting-pruning"],
  type: "output",
  subconcepts: ["count-backtrack-calls", "pruning-effect", "state-space-tree"],
  languages: LANGS3,
  seeds: 90, // about half the seeds separate all three mutants
  generate(seed) {
    const r = prng(seed + 4337);
    const difficulty = difficultyOf(seed);
    const n = { easy: 3, medium: 4, hard: 4, exam_plus: 5 }[difficulty];
    const xs = Array.from({ length: n }, () => r.int(1, 6));
    const T = r.int(3, Math.max(4, xs.reduce((a, b) => a + b, 0) - 2));
    const p: P = { xs, T };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["calls += 1", "count-backtrack-calls"], ["calls++", "count-backtrack-calls"], ["s > T", "pruning-effect"], ["sum > T", "pruning-effect"], ["go(i + 1, s + xs[i])", "state-space-tree"], ["go(i + 1, sum + xs[i])", "state-space-tree"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Subset sum over [${xs.join(", ")}] with target ${T}. go(i, sum) counts every call; it returns when sum > ${T} (pruned), counts a solution when sum == ${T}, returns at i == ${n}, and otherwise tries including then excluding xs[i]. What is printed?`,
      difficulty,
      watchedVars: ["i", "sum", "calls"],
      code,
      lineTags,
      mutations: [
        { tag: "pruning-ignored", whyWrong: "This count explores branches whose sum already exceeds the target. The pruning test stops them at once, so fewer calls are made.", code: mut("noPrune") },
        { tag: "state-tree-miscount", whyWrong: "This count includes only the leaves (solutions and i == n). Every call, inner ones included, adds 1.", code: mut("leavesOnly") },
        { tag: "prune-condition-wrong", whyWrong: "This output prunes when sum >= target, which also cuts off sums that hit the target exactly before they are counted.", code: mut("pruneGe") },
      ],
      explain: (answer) => `Each call adds 1; a branch ends at a solution, when the sum passes ${T}, or after the last number. Output: ${answer}`,
    };
  },
};
