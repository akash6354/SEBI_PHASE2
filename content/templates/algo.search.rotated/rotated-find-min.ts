/**
 * Output questions on a rotated sorted array (distinct values). find(t) is the classic modified binary search:
 * if a[lo] <= a[mid] the left half is sorted, else the right half is; minIndex compares a[mid] with a[hi].
 * The program prints find for a target in each sorted run, find for an absent value, and the minimum's index.
 * Wrong options are executed mutations: the sorted-half test missing its lower bound a[lo] <= t, the minimum search comparing
 * with a[lo], hi = mid - 1 in the minimum search (skipping a possible minimum), and a plain binary search
 * that ignores the rotation.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "noLower" | "minVsLo" | "plain" | "minHi";
type P = { a: number[]; t1: number; t2: number; t3: number };

function program(lang: Lang, p: P, m: Mut): string {
  const minCmp = m === "minVsLo" ? "a[mid] >= a[lo]" : "a[mid] > a[hi]";
  if (lang === "python") {
    const body = m === "plain"
      ? ["        if a[mid] < t:", "            lo = mid + 1", "        else:", "            hi = mid - 1"]
      : ["        if a[lo] <= a[mid]:", `            if ${m === "noLower" ? "t < a[mid]" : "a[lo] <= t < a[mid]"}:`, "                hi = mid - 1", "            else:", "                lo = mid + 1", "        elif a[mid] < t <= a[hi]:", "            lo = mid + 1", "        else:", "            hi = mid - 1"];
    return [
      "def find(a, t):",
      "    lo, hi = 0, len(a) - 1",
      "    while lo <= hi:",
      "        mid = (lo + hi) // 2",
      "        if a[mid] == t:",
      "            return mid",
      ...body,
      "    return -1",
      "",
      "def min_index(a):",
      "    lo, hi = 0, len(a) - 1",
      "    while lo < hi:",
      "        mid = (lo + hi) // 2",
      `        if ${minCmp}:`,
      "            lo = mid + 1",
      "        else:",
      `            hi = mid${m === "minHi" ? " - 1" : ""}`,
      "    return lo",
      "",
      `a = [${p.a.join(", ")}]`,
      `print(find(a, ${p.t1}), find(a, ${p.t2}), find(a, ${p.t3}), min_index(a))`,
    ].join("\n");
  }
  const java = lang === "java";
  const A = java ? "int[] a" : "const std::vector<int> &a";
  const len = java ? "a.length" : "(int) a.size()";
  const body = m === "plain"
    ? ["        if (a[mid] < t) lo = mid + 1; else hi = mid - 1;"]
    : ["        if (a[lo] <= a[mid]) {", `            if (${m === "noLower" ? "t < a[mid]" : "a[lo] <= t && t < a[mid]"}) hi = mid - 1; else lo = mid + 1;`, "        } else {", "            if (a[mid] < t && t <= a[hi]) lo = mid + 1; else hi = mid - 1;", "        }"];
  const ind = java ? "    " : "";
  const fns = [
    `${java ? "static " : ""}int find(${A}, int t) {`,
    `    int lo = 0, hi = ${len} - 1;`,
    "    while (lo <= hi) {",
    "        int mid = (lo + hi) / 2;",
    "        if (a[mid] == t) return mid;",
    ...body,
    "    }",
    "    return -1;",
    "}",
    `${java ? "static " : ""}int minIndex(${A}) {`,
    `    int lo = 0, hi = ${len} - 1;`,
    "    while (lo < hi) {",
    "        int mid = (lo + hi) / 2;",
    `        if (${minCmp}) lo = mid + 1; else hi = mid${m === "minHi" ? " - 1" : ""};`,
    "    }",
    "    return lo;",
    "}",
  ].map((l) => ind + l).join("\n");
  const decl = java ? `int[] a = {${p.a.join(", ")}};` : `std::vector<int> a = {${p.a.join(", ")}};`;
  const out = java
    ? `System.out.println(find(a, ${p.t1}) + " " + find(a, ${p.t2}) + " " + find(a, ${p.t3}) + " " + minIndex(a));`
    : `std::cout << find(a, ${p.t1}) << " " << find(a, ${p.t2}) << " " << find(a, ${p.t3}) << " " << minIndex(a) << std::endl;`;
  return java ? javaProg([decl, out], fns) : cppProg([decl, out], fns, "#include <iostream>\n#include <vector>");
}

function findSim(a: number[], t: number, m: Mut): number {
  let lo = 0, hi = a.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (a[mid] === t) return mid;
    if (m === "plain") { if (a[mid] < t) lo = mid + 1; else hi = mid - 1; continue; }
    if (a[lo] <= a[mid]) { if ((m === "noLower" || a[lo] <= t) && t < a[mid]) hi = mid - 1; else lo = mid + 1; }
    else if (a[mid] < t && t <= a[hi]) lo = mid + 1; else hi = mid - 1;
  }
  return -1;
}

function minSim(a: number[], m: Mut): number {
  let lo = 0, hi = a.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (m === "minVsLo" ? a[mid] >= a[lo] : a[mid] > a[hi]) lo = mid + 1; else hi = m === "minHi" ? mid - 1 : mid;
  }
  return lo;
}

export const template: Template = {
  id: "tpl-rotated-find-min",
  version: "1",
  nodeIds: ["algo.search.rotated"],
  type: "output",
  subconcepts: ["rotated-sorted-half", "rotated-min", "rotated-find-pivot"],
  languages: LANGS3,
  seeds: 120, // the discriminating-target filter rejects some arrays
  generate(seed) {
    const r = prng(seed + 1453);
    const difficulty = difficultyOf(seed);
    const n = { easy: 6, medium: 7, hard: 8, exam_plus: 9 }[difficulty];
    const sorted: number[] = [];
    let x = r.int(1, 5);
    for (let i = 0; i < n; i++) { sorted.push(x); x += r.int(1, 4); }
    const k = r.int(1, n - 1);
    const a = [...sorted.slice(k), ...sorted.slice(0, k)];
    let t3 = sorted[0] - 1;
    for (let v = sorted[0] + 1; v < sorted[n - 1]; v++) if (!a.includes(v) && r.chance(0.3)) { t3 = v; break; }
    // simulate every variant; keep targets for which at least three variants print something different
    const sim = (m: Mut, t1: number, t2: number) => [t1, t2, t3].map((t) => findSim(a, t, m)).join(" ") + " " + minSim(a, m);
    let pick: [number, number] | null = null;
    for (let tries = 0; tries < 40 && !pick; tries++) {
      const t1 = r.pick(a.slice(0, n - k)), t2 = r.pick(a.slice(n - k));
      if (t1 === t2) continue;
      const truth = sim(null, t1, t2);
      const outs = new Set((["noLower", "minVsLo", "plain", "minHi"] as Mut[]).map((m) => sim(m, t1, t2)).filter((o) => o !== truth));
      if (outs.size >= 3) pick = [t1, t2];
    }
    if (!pick) return null;
    const [t1, t2] = pick;
    const p: P = { a, t1, t2, t3 };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["a[lo] <= a[mid]", "rotated-sorted-half"], ["a[mid] > a[hi]", "rotated-min"], ["return lo", "rotated-find-pivot"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `a = [${a.join(", ")}] is a sorted array rotated at an unknown point. The program prints find(a, ${t1}), find(a, ${t2}), find(a, ${t3}) (-1 if absent) using the sorted-half binary search, and the index of the minimum found by comparing a[mid] with a[hi]. What is printed?`,
      difficulty,
      watchedVars: ["lo", "hi", "mid"],
      code,
      lineTags,
      mutations: [
        { tag: "rotated-sorted-half", whyWrong: "This output only checks t < a[mid] when the left half is sorted. A target in the other run is also smaller than a[mid]; it belongs to the left half only if a[lo] <= t too.", code: mut("noLower") },
        { tag: "rotated-min-wrong", whyWrong: "This minimum compares a[mid] with a[lo]. Only the comparison with a[hi] tells which side the drop is on.", code: mut("minVsLo") },
        { tag: "off-by-one-bound", whyWrong: "This minimum search sets hi = mid - 1 when a[mid] <= a[hi]. mid itself may be the minimum, so hi must become mid.", code: mut("minHi") },
        { tag: "rotation-ignored", whyWrong: "This output runs an ordinary binary search, which assumes the whole array is sorted. In a rotated array that can discard the half holding the target.", code: mut("plain") },
      ],
      explain: (answer) => `The array was rotated so it starts at ${a[0]}; the minimum ${sorted[0]} is at index ${n - k}. At each step one half is sorted; the search keeps it only if the target lies in its range. Output: ${answer}`,
    };
  },
};
