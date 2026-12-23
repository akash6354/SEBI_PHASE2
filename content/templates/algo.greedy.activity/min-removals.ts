/**
 * Output questions on the fewest intervals to remove so the rest do not overlap: greedily keep intervals in order
 * of END time, keeping one when its start is >= the last kept end; removals = n − kept. Touching intervals
 * ([1,3) and [3,5)) do not overlap. The program prints the removals and the kept intervals. Wrong options are
 * executed mutations: sorting by start, treating touching intervals as overlapping, and sorting by length.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "byStart" | "touchOverlap" | "byLength";
type P = { iv: [number, number][] };

function program(lang: Lang, p: P, m: Mut): string {
  const ge = m === "touchOverlap" ? ">" : ">=";
  if (lang === "python") {
    const key = m === "byStart" ? "lambda t: t[0]" : m === "byLength" ? "lambda t: t[1] - t[0]" : "lambda t: t[1]";
    return [
      `iv = [${p.iv.map(([a, b]) => `(${a}, ${b})`).join(", ")}]`,
      "kept, end = [], -1",
      `for s, e in sorted(iv, key=${key}):`,
      `    if s ${ge} end:`,
      "        kept.append(f\"{s}-{e}\")",
      "        end = e",
      'print(len(iv) - len(kept), " ".join(kept))',
    ].join("\n");
  }
  const java = lang === "java";
  const key = (v: string) => (m === "byStart" ? `${v}[0]` : m === "byLength" ? `(${v}[1] - ${v}[0])` : `${v}[1]`);
  const lines = java
    ? [`int[][] iv = {${p.iv.map(([a, b]) => `{${a}, ${b}}`).join(", ")}};`, `int[][] srt = iv.clone(); Arrays.sort(srt, (x, y) -> Integer.compare(${key("x")}, ${key("y")}));`, "StringBuilder kept = new StringBuilder();", "int end = -1, k = 0;", `for (int[] t : srt) if (t[0] ${ge} end) { kept.append(k++ > 0 ? " " : "").append(t[0]).append("-").append(t[1]); end = t[1]; }`, 'System.out.println((iv.length - k) + " " + kept);']
    : [`std::vector<std::vector<int>> iv = {${p.iv.map(([a, b]) => `{${a}, ${b}}`).join(", ")}};`, `std::vector<std::vector<int>> srt = iv; std::stable_sort(srt.begin(), srt.end(), [](const std::vector<int> &x, const std::vector<int> &y) { return ${key("x")} < ${key("y")}; });`, "std::string kept;", "int end = -1, k = 0;", `for (auto &t : srt) if (t[0] ${ge} end) { kept += (k++ > 0 ? " " : "") + std::to_string(t[0]) + "-" + std::to_string(t[1]); end = t[1]; }`, 'std::cout << (int) iv.size() - k << " " << kept << std::endl;'];
  return java ? javaProg(lines, "", "import java.util.Arrays;") : cppProg(lines, "", "#include <algorithm>\n#include <iostream>\n#include <string>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-min-removals",
  version: "1",
  nodeIds: ["algo.greedy.activity"],
  type: "output",
  subconcepts: ["sort-by-finish", "activity-compatibility", "activity-wrong-criteria"],
  languages: LANGS3,
  seeds: 250, // the touching-interval and distinct-mutants filters keep about one seed in six
  generate(seed) {
    const r = prng(seed + 9433);
    const difficulty = difficultyOf(seed);
    const n = { easy: 4, medium: 5, hard: 6, exam_plus: 7 }[difficulty];
    const iv: [number, number][] = [];
    const ends = new Set<number>(), starts = new Set<number>(), lens = new Set<number>();
    for (let t = 0; t < 300 && iv.length < n; t++) {
      const a = r.int(0, 20), b = a + r.int(1, 8);
      if (ends.has(b) || starts.has(a) || lens.has(b - a)) continue; // strict orders in every variant
      ends.add(b); starts.add(a); lens.add(b - a); iv.push([a, b]);
    }
    if (iv.length < n || !iv.some(([a]) => ends.has(a))) return null;
    const sim = (m: Mut) => {
      const k = (t: [number, number]) => (m === "byStart" ? t[0] : m === "byLength" ? t[1] - t[0] : t[1]);
      let end = -1; const kept: string[] = [];
      for (const t of [...iv].sort((x, y) => k(x) - k(y))) if (m === "touchOverlap" ? t[0] > end : t[0] >= end) { kept.push(`${t[0]}-${t[1]}`); end = t[1]; }
      return kept.join(" ");
    };
    const truth = sim(null);
    if (new Set((["byStart", "touchOverlap", "byLength"] as Mut[]).map(sim).filter((o) => o !== truth)).size < 3) return null;
    const p: P = { iv };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["t[1])", "sort-by-finish"], [">= end", "activity-compatibility"], ["sorted(iv", "activity-wrong-criteria"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Intervals [start, end): ${iv.map(([a, b]) => `[${a}, ${b})`).join(", ")}. To remove as few as possible so the rest never overlap, keep intervals greedily in order of end time whenever one starts at or after the last kept end. The program prints the number removed and the kept intervals. What is printed?`,
      difficulty,
      watchedVars: ["end", "kept"],
      code,
      lineTags,
      mutations: [
        { tag: "activity-wrong-sort", whyWrong: "This output processes intervals by start time, so one long early interval can block several others. Sorting by end time keeps the most.", code: mut("byStart") },
        { tag: "activity-overlap", whyWrong: "This output treats intervals that merely touch as overlapping. [a, b) and [b, c) share no point, so both can stay.", code: mut("touchOverlap") },
        { tag: "activity-shortest-first", whyWrong: "This output keeps the shortest intervals first. A short interval can still straddle two others; end-time order is what is optimal.", code: mut("byLength") },
      ],
      explain: (answer) => `Keeping the interval that ends earliest leaves the most room for the rest; everything else that clashes is removed. Output: ${answer}`,
    };
  },
};
