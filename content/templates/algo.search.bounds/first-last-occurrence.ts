/**
 * Output questions on finding the first and last occurrence of x in a sorted array with binary search that does
 * NOT stop at a match: first() records mid and continues LEFT (hi = mid − 1); last() records mid and continues
 * RIGHT (lo = mid + 1). The count is last − first + 1. Wrong options are executed mutations: returning at the
 * first match found, last() continuing left (so it equals first()), and the count computed as last − first.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "stopEarly" | "lastGoesLeft" | "countMinusOne";
type P = { a: number[]; x: number };

function program(lang: Lang, p: P, m: Mut): string {
  const onHit = (dir: "L" | "R") => (m === "stopEarly" ? "return mid" : dir === "L" || m === "lastGoesLeft" ? "res = mid; hi = mid - 1" : "res = mid; lo = mid + 1");
  const count = m === "countMinusOne" ? "l - f" : "l - f + 1";
  if (lang === "python") {
    const fn = (name: string, dir: "L" | "R") => [
      `def ${name}(a, x):`,
      "    lo, hi, res = 0, len(a) - 1, -1",
      "    while lo <= hi:",
      "        mid = (lo + hi) // 2",
      "        if a[mid] == x:",
      ...onHit(dir).split("; ").map((s) => `            ${s}`),
      "        elif a[mid] < x:",
      "            lo = mid + 1",
      "        else:",
      "            hi = mid - 1",
      "    return res",
    ];
    return [...fn("first", "L"), ...fn("last", "R"), `a, x = [${p.a.join(", ")}], ${p.x}`, "f, l = first(a, x), last(a, x)", `print(f, l, ${count})`].join("\n");
  }
  const java = lang === "java";
  const A = java ? "int[] a" : "const std::vector<int> &a";
  const fn = (name: string, dir: "L" | "R") =>
    `${java ? "    static " : ""}int ${name}(${A}, int x) { int lo = 0, hi = ${java ? "a.length" : "(int) a.size()"} - 1, res = -1; while (lo <= hi) { int mid = (lo + hi) / 2; if (a[mid] == x) { ${onHit(dir)}; } else if (a[mid] < x) lo = mid + 1; else hi = mid - 1; } return res; }`;
  const lines = [
    java ? `int[] a = {${p.a.join(", ")}};` : `std::vector<int> a = {${p.a.join(", ")}};`,
    `int f = first(a, ${p.x}), l = last(a, ${p.x});`,
    java ? `System.out.println(f + " " + l + " " + (${count}));` : `std::cout << f << " " << l << " " << (${count}) << std::endl;`,
  ];
  return java ? javaProg(lines, [fn("first", "L"), fn("last", "R")].join("\n")) : cppProg(lines, [fn("first", "L"), fn("last", "R")].join("\n"), "#include <iostream>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-first-last-occurrence",
  version: "1",
  nodeIds: ["algo.search.bounds"],
  type: "output",
  subconcepts: ["first-occurrence", "last-occurrence", "count-via-bounds"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 1511);
    const difficulty = difficultyOf(seed);
    const n = { easy: 7, medium: 9, hard: 11, exam_plus: 13 }[difficulty];
    const a = Array.from({ length: n }, () => r.int(1, 6)).sort((x, y) => x - y);
    const counts = new Map<number, number>();
    for (const v of a) counts.set(v, (counts.get(v) ?? 0) + 1);
    const reps = [...counts].filter(([, c]) => c >= 3).map(([v]) => v);
    if (!reps.length) return null;
    const x = r.pick(reps);
    const p: P = { a, x };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["hi = mid - 1", "first-occurrence"], ["lo = mid + 1", "last-occurrence"], ["l - f + 1", "count-via-bounds"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, mm)]));
    return {
      params: p,
      stem: `a = [${a.join(", ")}] (sorted), x = ${x}. first() is a binary search that, on a match, records mid and keeps searching LEFT; last() records mid and keeps searching RIGHT. The program prints first, last and the count last − first + 1. What is printed?`,
      difficulty,
      watchedVars: ["lo", "hi", "mid", "res"],
      code,
      lineTags,
      mutations: [
        { tag: "first-occ-stops-early", whyWrong: "This output returns the first matching mid the search happens to probe, which can be any copy of x. To find the first (or last) copy, record the match and keep narrowing.", code: mut("stopEarly") },
        { tag: "bound-lower-upper-swapped", whyWrong: "This output searches left after a match in last() too, so it finds the first copy again. last() must continue to the right.", code: mut("lastGoesLeft") },
        { tag: "count-bounds-plus-one", whyWrong: "This count is last − first, one short. Both ends are copies of x, so the count is last − first + 1.", code: mut("countMinusOne") },
      ],
      explain: (answer) => `x = ${x} occupies indices ${a.indexOf(x)}..${a.lastIndexOf(x)}; searching on past a match finds those ends. Output: ${answer}`,
    };
  },
};
