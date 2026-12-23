/**
 * Output questions on the minimum number of platforms: sort arrivals and departures separately and sweep; an
 * arrival at time a needs a new platform when a <= the earliest pending departure (a train leaving at the same
 * minute has not freed its platform yet). The program prints the maximum platforms in use and the time it was
 * first reached. Wrong options are executed mutations: < instead of <= (ties free the platform), departures not
 * sorted, and overlaps counted only against the first train.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "strictTie" | "unsortedDep" | "firstOnly";
type P = { arr: number[]; dep: number[] };

function program(lang: Lang, p: P, m: Mut): string {
  const le = m === "strictTie" ? "<" : "<=";
  if (lang === "python") {
    const body = m === "firstOnly"
      ? ["best = 1 + sum(1 for k in range(1, len(arr)) if arr[k] <= dep[0])", "when = arr[0]"]
      : ["a, d = sorted(arr), " + (m === "unsortedDep" ? "list(dep)" : "sorted(dep)"), "i = j = cur = best = when = 0", "while i < len(a):", `    if a[i] ${le} d[j]:`, "        cur += 1", "        if cur > best:", "            best, when = cur, a[i]", "        i += 1", "    else:", "        cur -= 1", "        j += 1"];
    return [`arr, dep = [${p.arr.join(", ")}], [${p.dep.join(", ")}]`, ...body, 'print(f"platforms={best} at={when}")'].join("\n");
  }
  const java = lang === "java";
  const n = p.arr.length;
  const sortA = java ? "Arrays.sort(a);" : "std::sort(a.begin(), a.end());";
  const sortD = m === "unsortedDep" ? "" : java ? "Arrays.sort(d);" : "std::sort(d.begin(), d.end());";
  const body = m === "firstOnly"
    ? ["int best = 1, when = a[0];", `for (int k = 1; k < ${n}; k++) if (a[k] <= d[0]) best++;`]
    : [sortA, sortD, "int i = 0, j = 0, cur = 0, best = 0, when = 0;", `while (i < ${n}) { if (a[i] ${le} d[j]) { cur++; if (cur > best) { best = cur; when = a[i]; } i++; } else { cur--; j++; } }`];
  const lines = [
    java ? `int[] a = {${p.arr.join(", ")}}, d = {${p.dep.join(", ")}};` : `std::vector<int> a = {${p.arr.join(", ")}}, d = {${p.dep.join(", ")}};`,
    ...body.filter(Boolean),
    java ? 'System.out.println("platforms=" + best + " at=" + when);' : 'std::cout << "platforms=" << best << " at=" << when << std::endl;',
  ];
  return java ? javaProg(lines, "", "import java.util.Arrays;") : cppProg(lines, "", "#include <algorithm>\n#include <iostream>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-platform-sweep",
  version: "1",
  nodeIds: ["algo.greedy.platforms"],
  type: "output",
  subconcepts: ["sort-arrivals-departures", "platforms-sweep", "platforms-tie-rule"],
  languages: LANGS3,
  seeds: 100, // about half the seeds separate all three mutants
  generate(seed) {
    const r = prng(seed + 9311);
    const difficulty = difficultyOf(seed);
    const n = { easy: 4, medium: 5, hard: 6, exam_plus: 7 }[difficulty];
    const arr: number[] = [], dep: number[] = [];
    for (let i = 0; i < n; i++) { const a = r.int(0, 20) * 5; arr.push(900 + a); dep.push(900 + a + r.int(1, 6) * 5); }
    // a tie (some arrival equals some departure) makes the <= rule matter
    if (!arr.some((a) => dep.includes(a))) { const k = r.int(1, n - 1); arr[k] = dep[0]; if (dep[k] <= arr[k]) dep[k] = arr[k] + 10; }
    if (arr.some((a, i) => dep[i] <= a)) return null;
    const p: P = { arr, dep };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["sorted(dep)", "sort-arrivals-departures"], ["Arrays.sort(d)", "sort-arrivals-departures"], ["std::sort(d.begin()", "sort-arrivals-departures"], ["<= d[j]", "platforms-tie-rule"], ["cur += 1", "platforms-sweep"], ["cur++", "platforms-sweep"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Trains (arrival, departure): ${arr.map((a, i) => `(${a}, ${p.dep[i]})`).join(", ")}. Arrivals and departures are sorted separately and swept; an arrival needs a platform when it is at or before the earliest pending departure. The program prints the most platforms in use at once and the arrival time when that was first reached. What is printed?`,
      difficulty,
      watchedVars: ["i", "j", "cur", "best"],
      code,
      lineTags,
      mutations: [
        { tag: "platform-tie-rule", whyWrong: "This output lets a train arriving at the same minute another departs reuse its platform (<). Here a departing train still occupies the platform at that minute, so the test is <=.", code: mut("strictTie") },
        { tag: "platforms-unsorted-departures", whyWrong: "This output sweeps the departures in input order. Both lists must be sorted for the sweep to compare each arrival with the earliest pending departure.", code: mut("unsortedDep") },
        { tag: "platform-overlap-miscount", whyWrong: "This output counts only the trains that overlap the FIRST train. Overlaps can peak later; the sweep tracks how many are present at every arrival.", code: mut("firstOnly") },
      ],
      explain: (answer) => `In time order, each arrival adds a platform and each departure frees one; the maximum of the running count is the answer. Output: ${answer}`,
    };
  },
};
