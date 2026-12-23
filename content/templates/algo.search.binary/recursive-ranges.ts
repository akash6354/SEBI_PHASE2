/**
 * Output questions on recursive binary search: bs(lo, hi) prints its range, compares a[mid] with x, and recurses
 * on (lo, mid − 1) or (mid + 1, hi); an empty range (lo > hi) returns -1. The program prints every range visited
 * and the result. Wrong options are executed mutations: recursing on (lo, mid) / (mid, hi) with a depth cap
 * (the range never excludes mid), the comparison reversed, and the midpoint rounded up.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "keepMid" | "reversed" | "roundUp";
type P = { a: number[]; x: number };

function program(lang: Lang, p: P, m: Mut): string {
  const mid = m === "roundUp" ? "(lo + hi + 1) / 2" : "(lo + hi) / 2";
  const lt = m === "reversed" ? ">" : "<";
  const left = m === "keepMid" ? "mid" : "mid - 1";
  const right = m === "keepMid" ? "mid" : "mid + 1";
  // keepMid can stall on a two-element range, so every variant carries a depth cap that the correct search never reaches
  if (lang === "python") {
    return [
      `a, x = [${p.a.join(", ")}], ${p.x}`,
      "seen = []",
      "def bs(lo, hi, depth):",
      "    if lo > hi or depth > 8:",
      "        return -1",
      `    mid = ${mid.replace("/", "//")}`,
      '    seen.append(f"{lo}-{hi}")',
      "    if a[mid] == x:",
      "        return mid",
      `    if a[mid] ${lt} x:`,
      `        return bs(${right}, hi, depth + 1)`,
      `    return bs(lo, ${left}, depth + 1)`,
      "r = bs(0, len(a) - 1, 0)",
      'print(" ".join(seen), "->", r)',
    ].join("\n");
  }
  const java = lang === "java";
  const st = java ? "    static " : "";
  const helper = [
    java ? `    static int[] a = {${p.a.join(", ")}};` : `int a[] = {${p.a.join(", ")}};`,
    java ? "    static StringBuilder seen = new StringBuilder();" : "std::string seen;",
    `${st}int bs(int lo, int hi, int x, int depth) {`,
    `${java ? "    " : ""}    if (lo > hi || depth > 8) return -1;`,
    `${java ? "    " : ""}    int mid = ${mid};`,
    `${java ? "    " : ""}    ${java ? 'seen.append(seen.length() > 0 ? " " : "").append(lo).append("-").append(hi);' : 'seen += (seen.empty() ? "" : " ") + std::to_string(lo) + "-" + std::to_string(hi);'}`,
    `${java ? "    " : ""}    if (a[mid] == x) return mid;`,
    `${java ? "    " : ""}    if (a[mid] ${lt} x) return bs(${right}, hi, x, depth + 1);`,
    `${java ? "    " : ""}    return bs(lo, ${left}, x, depth + 1);`,
    `${java ? "    " : ""}}`,
  ].join("\n");
  const lines = [`int r = bs(0, ${p.a.length - 1}, ${p.x}, 0);`, java ? 'System.out.println(seen + " -> " + r);' : 'std::cout << seen << " -> " << r << std::endl;'];
  return java ? javaProg(lines, helper) : cppProg(lines, helper, "#include <iostream>\n#include <string>");
}

export const template: Template = {
  id: "tpl-bs-recursive-ranges",
  version: "1",
  nodeIds: ["algo.search.binary"],
  type: "trace",
  subconcepts: ["binary-search-recursive", "binary-search-bounds-update", "binary-search-mid"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 4157);
    const difficulty = difficultyOf(seed);
    const n = { easy: 7, medium: 9, hard: 12, exam_plus: 15 }[difficulty];
    const a: number[] = [];
    let v = r.int(1, 5);
    for (let i = 0; i < n; i++) { a.push(v); v += r.int(1, 5); }
    const gaps = a.slice(1).map((y, k) => (y - a[k] > 1 ? a[k] + 1 : null)).filter((y): y is number => y !== null);
    const x = r.chance(0.7) || !gaps.length ? r.pick(a) : r.pick(gaps); // present, or absent inside the range
    const p: P = { a, x };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["return bs(mid + 1", "binary-search-bounds-update"], ["bs(mid + 1, hi", "binary-search-bounds-update"], ["(lo + hi) / 2", "binary-search-mid"], ["(lo + hi) // 2", "binary-search-mid"], ["def bs", "binary-search-recursive"], ["int bs(", "binary-search-recursive"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, mm)]));
    return {
      params: p,
      stem: `Recursive binary search for x = ${x} in [${a.join(", ")}]: bs(lo, hi) records "lo-hi", returns mid on a hit, and otherwise recurses on (mid + 1, hi) when a[mid] < x or (lo, mid − 1) when a[mid] > x; an empty range returns -1. What does the program print (ranges, then the result)?`,
      difficulty,
      watchedVars: ["lo", "hi", "mid"],
      code,
      lineTags,
      mutations: [
        { tag: "bs-bounds-mixed", whyWrong: "This trace keeps mid inside the next range, so ranges shrink too slowly (or stall). mid has been checked; the next range is mid + 1..hi or lo..mid − 1.", code: mut("keepMid") },
        { tag: "bs-comparison-reversed", whyWrong: "This trace goes right when a[mid] > x. If a[mid] is too big, x can only be to the LEFT.", code: mut("reversed") },
        { tag: "bs-mid-rounding", whyWrong: "This trace rounds the midpoint up. Here mid = (lo + hi) / 2 rounds down, which changes every probe on even-length ranges.", code: mut("roundUp") },
      ],
      explain: (answer) => `Each call halves [lo, hi] around mid = (lo + hi) / 2 until a[mid] == x or the range is empty. Output: ${answer}`,
    };
  },
};
