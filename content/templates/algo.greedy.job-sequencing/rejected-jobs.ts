/**
 * Output questions on which jobs job sequencing rejects and how much profit is lost: jobs are taken by profit
 * (highest first) into the latest free slot at or before their deadline; a job with no free slot is rejected. The
 * program prints the rejected jobs, the profit kept and the profit lost. Wrong options are executed mutations:
 * a job placed only exactly at its deadline (no earlier slot tried), jobs taken by deadline order, and deadlines
 * ignored (one slot per job, any slot allowed).
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "exactSlot" | "byDeadline" | "tooManySlots";
type P = { names: string; d: number[]; pr: number[] };

function program(lang: Lang, p: P, m: Mut): string {
  const n = p.d.length, D = Math.max(...p.d);
  const slots = m === "tooManySlots" ? n : D;
  if (lang === "python") {
    const key = m === "byDeadline" ? "lambda i: d[i]" : "lambda i: -pr[i]";
    const scan = m === "exactSlot" ? "[d[i]]" : "range(d[i], 0, -1)";
    return [
      `names, d, pr = "${p.names}", [${p.d.join(", ")}], [${p.pr.join(", ")}]`,
      `free = [True] * (${slots} + 1)`,
      "rej, kept = [], 0",
      `for i in sorted(range(len(d)), key=${key}):`,
      `    for t in ${m === "tooManySlots" ? `range(${slots}, 0, -1)` : scan}:`,
      "        if free[t]:",
      "            free[t] = False",
      "            kept += pr[i]",
      "            break",
      "    else:",
      "        rej.append(names[i])",
      'print("".join(sorted(rej)) or "-", kept, sum(pr) - kept)',
    ].join("\n");
  }
  const java = lang === "java";
  const cmp = m === "byDeadline" ? "d[x] - d[y]" : "pr[y] - pr[x]";
  const scan = m === "exactSlot" ? "for (int t = d[i]; t == d[i]; t--)" : m === "tooManySlots" ? `for (int t = ${slots}; t >= 1; t--)` : "for (int t = d[i]; t >= 1; t--)";
  const lines = [
    java ? `int[] d = {${p.d.join(", ")}}, pr = {${p.pr.join(", ")}};` : `std::vector<int> d = {${p.d.join(", ")}}, pr = {${p.pr.join(", ")}};`,
    java ? `String names = "${p.names}";` : `std::string names = "${p.names}";`,
    `int n = ${n}, kept = 0, total = 0;`,
    java ? `boolean[] free = new boolean[${Math.max(slots, D)} + 1]; java.util.Arrays.fill(free, true);` : `std::vector<bool> free(${Math.max(slots, D)} + 1, true);`,
    java ? "Integer[] order = new Integer[n]; for (int i = 0; i < n; i++) order[i] = i;" : "std::vector<int> order(n); for (int i = 0; i < n; i++) order[i] = i;",
    java ? `java.util.Arrays.sort(order, (x, y) -> ${cmp});` : `std::stable_sort(order.begin(), order.end(), [&](int x, int y) { return ${cmp} < 0; });`,
    java ? "StringBuilder rej = new StringBuilder();" : "std::string rej;",
    `for (int i : order) { total += pr[i]; ${java ? "boolean" : "bool"} placed = false; ${scan} if (free[t]) { free[t] = false; kept += pr[i]; placed = true; break; } if (!placed) ${java ? "rej.append(names.charAt(i));" : "rej += names[i];"} }`,
    java ? "char[] rc = rej.toString().toCharArray(); java.util.Arrays.sort(rc); String rs = rc.length > 0 ? new String(rc) : \"-\";" : 'std::sort(rej.begin(), rej.end()); std::string rs = rej.empty() ? "-" : rej;',
    java ? 'System.out.println(rs + " " + kept + " " + (total - kept));' : 'std::cout << rs << " " << kept << " " << total - kept << std::endl;',
  ];
  return java ? javaProg(lines) : cppProg(lines, "", "#include <algorithm>\n#include <iostream>\n#include <string>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-job-rejected",
  version: "1",
  nodeIds: ["algo.greedy.job-sequencing"],
  type: "output",
  subconcepts: ["latest-free-slot", "sort-by-profit", "job-sequencing-result"],
  languages: LANGS3,
  seeds: 100, // the distinct-mutants filter keeps about half of the seeds
  generate(seed) {
    const r = prng(seed + 1667);
    const difficulty = difficultyOf(seed);
    const n = { easy: 4, medium: 5, hard: 6, exam_plus: 7 }[difficulty];
    const d = Array.from({ length: n }, () => r.int(1, 3));
    const pr = r.shuffle(Array.from({ length: 20 }, (_, x) => (x + 1) * 5)).slice(0, n);
    const names = "ABCDEFG".slice(0, n);
    const D = Math.max(...d);
    const sim = (m: Mut) => {
      const slots = m === "tooManySlots" ? n : D;
      const free = Array(Math.max(slots, D) + 1).fill(true);
      const order = [...d.keys()].sort((x, y) => (m === "byDeadline" ? d[x] - d[y] : pr[y] - pr[x]) || x - y);
      const rej: string[] = []; let kept = 0;
      for (const i of order) {
        let placed = false;
        for (let t = m === "tooManySlots" ? slots : d[i]; t >= 1 && (m !== "exactSlot" || t === d[i]); t--) if (free[t]) { free[t] = false; kept += pr[i]; placed = true; break; }
        if (!placed) rej.push(names[i]);
      }
      return `${rej.sort().join("") || "-"} ${kept}`;
    };
    const truth = sim(null);
    if (new Set((["exactSlot", "byDeadline", "tooManySlots"] as Mut[]).map(sim).filter((o) => o !== truth)).size < 3) return null;
    const p: P = { names, d, pr };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["range(d[i], 0, -1)", "latest-free-slot"], ["t >= 1; t--", "latest-free-slot"], ["-pr[i]", "sort-by-profit"], ["pr[y] - pr[x]", "sort-by-profit"], ["kept", "job-sequencing-result"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Unit-time jobs (name, deadline, profit): ${[...names].map((c, i) => `${c}(${d[i]}, ${pr[i]})`).join(", ")}. Taking jobs by profit, highest first, each goes into the latest free slot no later than its deadline (slots 1..${D}); a job with no such slot is rejected. The program prints the rejected jobs (alphabetical, "-" if none), the profit kept and the profit lost. What is printed?`,
      difficulty,
      watchedVars: ["free", "kept"],
      code,
      lineTags,
      mutations: [
        { tag: "earliest-slot-used", whyWrong: "This output tries only the slot equal to the deadline. If that slot is taken, any earlier free slot still meets the deadline.", code: mut("exactSlot") },
        { tag: "sort-by-deadline", whyWrong: "This output considers jobs in deadline order, which can fill slots with cheap jobs. The greedy order is by profit.", code: mut("byDeadline") },
        { tag: "deadline-ignored", whyWrong: `This output allows as many slots as there are jobs. Only slots 1..${D} (the largest deadline) can be used; no job may run after its deadline.`, code: mut("tooManySlots") },
      ],
      explain: (answer) => `Most profitable first, each job takes the latest free slot that still meets its deadline; the rest are rejected. Output: ${answer}`,
    };
  },
};
