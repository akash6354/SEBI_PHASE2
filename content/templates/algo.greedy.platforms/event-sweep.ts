/**
 * Output questions on counting platforms with a merged event list: each train gives (arrival, +1) and
 * (departure, −1); events are sorted by time, and at equal times ARRIVALS come first (a departing train still holds
 * its platform at that minute). The program prints the running count after every event and the maximum. Wrong
 * options are executed mutations: departures first at equal times, events in input order (unsorted), and the
 * departure event forgotten (never −1).
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "depFirst" | "unsorted" | "noDepart";
type P = { arr: number[]; dep: number[] };

function program(lang: Lang, p: P, m: Mut): string {
  // tie key: arrival (+1) sorts before departure (-1) by default, i.e. key (t, -delta)
  const tie = m === "depFirst" ? "d" : "-d";
  const dval = m === "noDepart" ? "0" : "-1";
  if (lang === "python") {
    return [
      `arr, dep = [${p.arr.join(", ")}], [${p.dep.join(", ")}]`,
      `ev = [(a, 1) for a in arr] + [(d, ${dval}) for d in dep]`,
      ...(m === "unsorted" ? [] : [`ev.sort(key=lambda e: (e[0], ${tie.replace("d", "e[1]")}))`]),
      "cur, best, trace = 0, 0, []",
      "for t, d in ev:",
      "    cur += d",
      "    best = max(best, cur)",
      "    trace.append(str(cur))",
      'print(",".join(trace), "max=" + str(best))',
    ].join("\n");
  }
  const java = lang === "java";
  const sortLine = m === "unsorted" ? "" : java
    ? `ev.sort((x, y) -> x[0] != y[0] ? Integer.compare(x[0], y[0]) : Integer.compare(${m === "depFirst" ? "x[1], y[1]" : "y[1], x[1]"}));`
    : `std::stable_sort(ev.begin(), ev.end(), [](const std::pair<int, int> &x, const std::pair<int, int> &y) { return x.first != y.first ? x.first < y.first : ${m === "depFirst" ? "x.second < y.second" : "x.second > y.second"}; });`;
  const lines = java
    ? [`int[] arr = {${p.arr.join(", ")}}, dep = {${p.dep.join(", ")}};`, "List<int[]> ev = new ArrayList<>();", "for (int a : arr) ev.add(new int[] {a, 1});", `for (int d : dep) ev.add(new int[] {d, ${dval}});`, sortLine, "int cur = 0, best = 0;", "StringBuilder tr = new StringBuilder();", 'for (int[] e : ev) { cur += e[1]; best = Math.max(best, cur); tr.append(tr.length() > 0 ? "," : "").append(cur); }', 'System.out.println(tr + " max=" + best);']
    : [`std::vector<int> arr = {${p.arr.join(", ")}}, dep = {${p.dep.join(", ")}};`, "std::vector<std::pair<int, int>> ev;", "for (int a : arr) ev.push_back({a, 1});", `for (int d : dep) ev.push_back({d, ${dval}});`, sortLine, "int cur = 0, best = 0;", "std::string tr;", 'for (auto &e : ev) { cur += e.second; best = std::max(best, cur); tr += (tr.empty() ? "" : ",") + std::to_string(cur); }', 'std::cout << tr << " max=" << best << std::endl;'];
  return java ? javaProg(lines.filter(Boolean), "", "import java.util.ArrayList;\nimport java.util.List;") : cppProg(lines.filter(Boolean), "", "#include <algorithm>\n#include <iostream>\n#include <string>\n#include <utility>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-platform-events",
  version: "1",
  nodeIds: ["algo.greedy.platforms"],
  type: "trace",
  subconcepts: ["platforms-sweep", "platforms-tie-rule", "sort-arrivals-departures"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 2687);
    const difficulty = difficultyOf(seed);
    const n = { easy: 3, medium: 4, hard: 4, exam_plus: 5 }[difficulty];
    const arr: number[] = [], dep: number[] = [];
    for (let i = 0; i < n; i++) { const a = 900 + r.int(0, 12) * 5; arr.push(a); dep.push(a + r.int(1, 5) * 5); }
    if (!arr.some((a) => dep.includes(a))) { const k = r.int(1, n - 1); arr[k] = dep[0]; dep[k] = arr[k] + 10; }
    const p: P = { arr, dep };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["cur += d", "platforms-sweep"], ["cur += e", "platforms-sweep"], ["-e[1]", "platforms-tie-rule"], ["y[1], x[1]", "platforms-tie-rule"], ["x.second > y.second", "platforms-tie-rule"], ["ev.sort", "sort-arrivals-departures"], ["stable_sort", "sort-arrivals-departures"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Trains (arrival, departure): ${arr.map((a, i) => `(${a}, ${dep[i]})`).join(", ")}. Each arrival is a +1 event and each departure a −1 event; events are sorted by time, arrivals before departures at the same time. The program prints the platforms in use after each event and the maximum. What is printed?`,
      difficulty,
      watchedVars: ["cur", "best"],
      code,
      lineTags,
      mutations: [
        { tag: "platform-tie-rule", whyWrong: "This output processes departures first at equal times, freeing a platform for a train arriving that same minute. Here the departing train still occupies it, so arrivals go first.", code: mut("depFirst") },
        { tag: "platforms-unsorted-departures", whyWrong: "This output sweeps the events in input order (all arrivals, then all departures). The sweep only works on events sorted by time.", code: mut("unsorted") },
        { tag: "platform-overlap-miscount", whyWrong: "This output never frees a platform (departures add nothing), so it just counts arrivals. Each departure gives a platform back.", code: mut("noDepart") },
      ],
      explain: (answer) => `Sorted by time with arrivals first on ties, the running count is the number of trains present; its peak is the platforms needed. Output: ${answer}`,
    };
  },
};
