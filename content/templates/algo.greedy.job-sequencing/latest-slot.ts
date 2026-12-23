/**
 * Output questions on job sequencing with deadlines (unit-time jobs): sort by profit (highest first) and put each
 * job in the LATEST free slot at or before its deadline; skip it if none is free. The program prints the
 * schedule (slot 1..maxDeadline, "-" for empty) and the total profit.
 * Wrong options are executed mutations: the earliest free slot used, jobs sorted by deadline, and deadlines
 * ignored (any free slot).
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "earliest" | "byDeadline" | "noDeadline";
type P = { names: string; d: number[]; pr: number[] };

function program(lang: Lang, p: P, m: Mut): string {
  const D = Math.max(...p.d);
  const lim = m === "noDeadline" ? "D" : "d[i]";
  if (lang === "python") {
    const key = m === "byDeadline" ? "lambda i: d[i]" : "lambda i: -pr[i]";
    const scan = m === "earliest" ? `range(1, ${lim} + 1)` : `range(${lim}, 0, -1)`;
    return [
      `names, d, pr = "${p.names}", [${p.d.join(", ")}], [${p.pr.join(", ")}]`,
      `D = ${D}`,
      'slot, total = ["-"] * (D + 1), 0',
      `for i in sorted(range(len(d)), key=${key}):`,
      `    for t in ${scan}:`,
      '        if slot[t] == "-":',
      "            slot[t] = names[i]",
      "            total += pr[i]",
      "            break",
      'print("".join(slot[1:]), total)',
    ].join("\n");
  }
  const java = lang === "java";
  const n = p.d.length;
  const cmp = m === "byDeadline" ? "d[x] - d[y]" : "pr[y] - pr[x]";
  const scan = m === "earliest" ? `for (int t = 1; t <= ${lim}; t++)` : `for (int t = ${lim}; t >= 1; t--)`;
  const lines = [
    java ? `int[] d = {${p.d.join(", ")}}, pr = {${p.pr.join(", ")}};` : `std::vector<int> d = {${p.d.join(", ")}}, pr = {${p.pr.join(", ")}};`,
    java ? `String names = "${p.names}";` : `std::string names = "${p.names}";`,
    `int D = ${D}, total = 0;`,
    java ? `Integer[] order = new Integer[${n}];` : `std::vector<int> order(${n});`,
    `for (int i = 0; i < ${n}; i++) order[i] = i;`,
    java ? `Arrays.sort(order, (x, y) -> ${cmp});` : `std::stable_sort(order.begin(), order.end(), [&](int x, int y) { return ${cmp} < 0; });`,
    java ? "char[] slot = new char[D + 1]; Arrays.fill(slot, '-');" : "std::string slot(D + 1, '-');",
    `for (int i : order) ${scan} if (slot[t] == '-') { slot[t] = names${java ? ".charAt(i)" : "[i]"}; total += pr[i]; break; }`,
    java ? 'System.out.println(new String(slot, 1, D) + " " + total);' : 'std::cout << slot.substr(1) << " " << total << std::endl;',
  ];
  return java ? javaProg(lines, "", "import java.util.Arrays;") : cppProg(lines, "", "#include <algorithm>\n#include <iostream>\n#include <string>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-job-latest-slot",
  version: "1",
  nodeIds: ["algo.greedy.job-sequencing"],
  type: "output",
  subconcepts: ["sort-by-profit", "latest-free-slot", "job-sequencing-result"],
  languages: LANGS3,
  seeds: 100, // about half the seeds separate all three mutants
  generate(seed) {
    const r = prng(seed + 7517);
    const difficulty = difficultyOf(seed);
    const n = { easy: 4, medium: 5, hard: 6, exam_plus: 6 }[difficulty];
    const d = Array.from({ length: n }, () => r.int(1, 3));
    const pr = r.shuffle(Array.from({ length: 20 }, (_, x) => (x + 1) * 5)).slice(0, n); // distinct profits
    if (new Set(d).size === n) return null;
    const names = "ABCDEF".slice(0, n);
    const p: P = { names, d, pr };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["-pr[i]", "sort-by-profit"], ["pr[y] - pr[x]", "sort-by-profit"], ["range(d[i], 0, -1)", "latest-free-slot"], ["t = d[i]; t >= 1", "latest-free-slot"], ["total +=", "job-sequencing-result"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Unit-time jobs (name, deadline, profit): ${[...names].map((c, i) => `${c}(${d[i]}, ${pr[i]})`).join(", ")}. Greedy job sequencing takes jobs by profit, highest first, placing each in the latest free slot no later than its deadline. The program prints the schedule for slots 1..${Math.max(...d)} ("-" = empty) and the total profit. What is printed?`,
      difficulty,
      watchedVars: ["slot", "total"],
      code,
      lineTags,
      mutations: [
        { tag: "earliest-slot-used", whyWrong: "This schedule puts each job in the EARLIEST free slot, which can block a later job with a tighter deadline. Use the latest free slot before the deadline.", code: mut("earliest") },
        { tag: "sort-by-deadline", whyWrong: "This schedule takes jobs in deadline order. Greedy job sequencing considers the most profitable jobs first.", code: mut("byDeadline") },
        { tag: "deadline-ignored", whyWrong: "This schedule lets a job run after its deadline. A job may only use slots 1..deadline.", code: mut("noDeadline") },
      ],
      explain: (answer) => `By profit: ${[...names].map((c, i) => ({ c, v: pr[i] })).sort((x, y) => y.v - x.v).map((x) => x.c).join(" > ")}; each takes the latest free slot up to its deadline. Output: ${answer}`,
    };
  },
};
