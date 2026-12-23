/**
 * Output questions on interpolation search: the probe is pos = lo + (x − a[lo]) · (hi − lo) / (a[hi] − a[lo])
 * (integer arithmetic, multiplication BEFORE division), then lo or hi moves past pos. The program prints every
 * probed index and the result. Wrong options are executed mutations: dividing before multiplying (the fraction
 * truncated to 0), a plain midpoint (binary search), and the range not narrowed past pos (pos kept, with a probe
 * cap so it ends).
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "divFirst" | "midpoint" | "keepPos";
type P = { a: number[]; x: number };

function program(lang: Lang, p: P, m: Mut): string {
  const pos = m === "divFirst" ? "lo + (x - a[lo]) / (a[hi] - a[lo]) * (hi - lo)" : m === "midpoint" ? "(lo + hi) / 2" : "lo + (x - a[lo]) * (hi - lo) / (a[hi] - a[lo])";
  const nlo = m === "keepPos" ? "pos" : "pos + 1", nhi = m === "keepPos" ? "pos" : "pos - 1";
  if (lang === "python") {
    return [
      `a, x = [${p.a.join(", ")}], ${p.x}`,
      "lo, hi, probes, found = 0, len(a) - 1, [], -1",
      "while lo <= hi and a[lo] <= x <= a[hi] and len(probes) < 10:",
      "    if a[hi] == a[lo]:",
      "        pos = lo",
      "    else:",
      `        pos = ${pos.replace(/\//g, "//")}`,
      "    probes.append(pos)",
      "    if a[pos] == x:",
      "        found = pos",
      "        break",
      "    if a[pos] < x:",
      `        lo = ${nlo}`,
      "    else:",
      `        hi = ${nhi}`,
      'print(",".join(map(str, probes)), "->", found)',
    ].join("\n");
  }
  const java = lang === "java";
  const lines = [
    java ? `int[] a = {${p.a.join(", ")}};` : `std::vector<int> a = {${p.a.join(", ")}};`,
    `int x = ${p.x}, lo = 0, hi = ${p.a.length - 1}, found = -1, cnt = 0;`,
    java ? "StringBuilder pr = new StringBuilder();" : "std::string pr;",
    `while (lo <= hi && a[lo] <= x && x <= a[hi] && cnt < 10) { int pos = a[hi] == a[lo] ? lo : ${pos}; cnt++; ${java ? 'pr.append(pr.length() > 0 ? "," : "").append(pos);' : 'pr += (pr.empty() ? "" : ",") + std::to_string(pos);'} if (a[pos] == x) { found = pos; break; } if (a[pos] < x) lo = ${nlo}; else hi = ${nhi}; }`,
    java ? 'System.out.println(pr + " -> " + found);' : 'std::cout << pr << " -> " << found << std::endl;',
  ];
  return java ? javaProg(lines) : cppProg(lines, "", "#include <iostream>\n#include <string>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-interp-probes",
  version: "1",
  nodeIds: ["algo.search.jump-interp"],
  type: "trace",
  subconcepts: ["interpolation-formula", "interpolation-uniform-data"],
  languages: LANGS3,
  seeds: 140, // the distinct-mutants filter keeps about a third of the seeds
  generate(seed) {
    const r = prng(seed + 6311);
    const difficulty = difficultyOf(seed);
    const n = { easy: 8, medium: 10, hard: 12, exam_plus: 15 }[difficulty];
    // roughly uniform data with a little noise
    const step = r.int(3, 9);
    const a: number[] = [];
    for (let i = 0; i < n; i++) a.push(r.int(0, difficulty === "easy" ? 2 : step) + i * step + (i > 0 ? 3 : 0));
    for (let i = 1; i < n; i++) if (a[i] <= a[i - 1]) a[i] = a[i - 1] + 1;
    const x = r.chance(0.8) ? a[r.int(1, n - 2)] : a[r.int(1, n - 2)] + 1;
    const sim = (m: Mut) => {
      let lo = 0, hi = n - 1, found = -1;
      const probes: number[] = [];
      while (lo <= hi && a[lo] <= x && x <= a[hi] && probes.length < 10) {
        const pos = a[hi] === a[lo] ? lo : m === "divFirst" ? lo + Math.trunc((x - a[lo]) / (a[hi] - a[lo])) * (hi - lo) : m === "midpoint" ? (lo + hi) >> 1 : lo + Math.trunc(((x - a[lo]) * (hi - lo)) / (a[hi] - a[lo]));
        probes.push(pos);
        if (a[pos] === x) { found = pos; break; }
        if (a[pos] < x) lo = m === "keepPos" ? pos : pos + 1; else hi = m === "keepPos" ? pos : pos - 1;
      }
      return `${probes.join(",")} ${found}`;
    };
    const truth = sim(null);
    if (new Set((["divFirst", "midpoint", "keepPos"] as Mut[]).map(sim).filter((o) => o !== truth)).size < 3) return null;
    const p: P = { a, x };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["(x - a[lo]) * (hi - lo)", "interpolation-formula"], ["a[lo] <= x", "interpolation-uniform-data"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Interpolation search for ${x} in [${a.join(", ")}]: pos = lo + (x − a[lo])·(hi − lo) / (a[hi] − a[lo]) with integer division, then lo = pos + 1 or hi = pos − 1 as with binary search, while x lies within a[lo]..a[hi]. The program prints every probed index and the index found (-1 if absent). What is printed?`,
      difficulty,
      watchedVars: ["lo", "hi", "pos"],
      code,
      lineTags,
      mutations: [
        { tag: "interpolation-formula-misread", whyWrong: "This output divides before multiplying, so (x − a[lo]) / (a[hi] − a[lo]) truncates to 0 and every probe lands on lo. Multiply by (hi − lo) first.", code: mut("divFirst") },
        { tag: "search-cost-confused", whyWrong: "This output probes the midpoint, which is binary search. Interpolation estimates where x should be from the values at the ends.", code: mut("midpoint") },
        { tag: "interpolation-range-not-narrowed", whyWrong: "This output keeps pos inside the next range (lo = pos / hi = pos), so the same probe can repeat. pos has been checked; move one past it.", code: mut("keepPos") },
      ],
      explain: (answer) => `On near-uniform data the first estimate lands at or next to x, so few probes are needed. Output: ${answer}`,
    };
  },
};
