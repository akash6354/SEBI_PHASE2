/**
 * Output questions on the minimum of a rotated sorted array WITH duplicates: compare a[mid] with a[hi]; if
 * greater, lo = mid + 1; if smaller, hi = mid; if EQUAL the half cannot be decided, so shrink hi by one. The
 * program prints the minimum's index and the number of probes. Wrong options are executed mutations: equal
 * treated as "smaller" (hi = mid, which can skip the minimum), equal treated as "greater", and the comparison made
 * with a[lo] instead.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "eqAsSmaller" | "eqAsGreater" | "vsLo";
type P = { a: number[] };

function program(lang: Lang, p: P, m: Mut): string {
  const other = m === "vsLo" ? "a[lo]" : "a[hi]";
  const eqStep = m === "eqAsSmaller" ? "hi = mid" : m === "eqAsGreater" ? "lo = mid + 1" : "hi -= 1";
  if (lang === "python") {
    return [
      `a = [${p.a.join(", ")}]`,
      "lo, hi, probes = 0, len(a) - 1, 0",
      "while lo < hi:",
      "    mid = (lo + hi) // 2",
      "    probes += 1",
      `    if a[mid] > ${other}:`,
      "        lo = mid + 1",
      `    elif a[mid] < ${other}:`,
      "        hi = mid",
      "    else:",
      `        ${eqStep}`,
      'print(lo, a[lo], probes)',
    ].join("\n");
  }
  const java = lang === "java";
  const lines = [
    java ? `int[] a = {${p.a.join(", ")}};` : `std::vector<int> a = {${p.a.join(", ")}};`,
    `int lo = 0, hi = ${p.a.length - 1}, probes = 0;`,
    `while (lo < hi) { int mid = (lo + hi) / 2; probes++; if (a[mid] > ${other}) lo = mid + 1; else if (a[mid] < ${other}) hi = mid; else ${eqStep}; }`,
    java ? 'System.out.println(lo + " " + a[lo] + " " + probes);' : 'std::cout << lo << " " << a[lo] << " " << probes << std::endl;',
  ];
  return java ? javaProg(lines) : cppProg(lines, "", "#include <iostream>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-rotated-min-dups",
  version: "1",
  nodeIds: ["algo.search.rotated"],
  type: "output",
  subconcepts: ["rotated-duplicates", "rotated-min"],
  languages: LANGS3,
  seeds: 600, // duplicates plus three separating mutants are rare: about one seed in twenty
  generate(seed) {
    const r = prng(seed + 7027);
    const difficulty = difficultyOf(seed);
    const n = { easy: 6, medium: 7, hard: 8, exam_plus: 9 }[difficulty];
    const sorted: number[] = [];
    let v = r.int(1, 3);
    for (let i = 0; i < n; i++) { sorted.push(v); if (r.chance(0.5)) v += r.int(1, 3); }
    const k = r.int(1, n - 1);
    const a = [...sorted.slice(k), ...sorted.slice(0, k)];
    if (new Set(a).size === a.length || a[0] === Math.min(...a)) return null;
    // simulate every variant and keep arrays where all three mistakes print something different
    const sim = (m: Mut) => {
      let lo = 0, hi = n - 1, probes = 0;
      while (lo < hi) {
        const mid = (lo + hi) >> 1; probes++;
        const o = m === "vsLo" ? a[lo] : a[hi];
        if (a[mid] > o) lo = mid + 1; else if (a[mid] < o) hi = mid; else if (m === "eqAsSmaller") hi = mid; else if (m === "eqAsGreater") lo = mid + 1; else hi -= 1;
      }
      return `${lo} ${a[lo]} ${probes}`;
    };
    const truth = sim(null);
    if (new Set((["eqAsSmaller", "eqAsGreater", "vsLo"] as Mut[]).map(sim).filter((o) => o !== truth)).size < 3) return null;
    const p: P = { a };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["hi -= 1", "rotated-duplicates"], ["a[mid] > a[hi]", "rotated-min"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `a = [${a.join(", ")}] is a sorted array (with repeated values) rotated at some point. To find the minimum: compare a[mid] with a[hi]; greater → lo = mid + 1, smaller → hi = mid, equal → hi = hi − 1. The program prints the final index, the value there and the number of probes. What is printed?`,
      difficulty,
      watchedVars: ["lo", "hi", "mid", "probes"],
      code,
      lineTags,
      mutations: [
        { tag: "rotated-duplicates-ignored", whyWrong: "This output treats a[mid] == a[hi] like a[mid] < a[hi]. With duplicates an equal value does not show which side the drop is on; only hi − 1 is safe.", code: mut("eqAsSmaller") },
        { tag: "rotated-equal-as-greater", whyWrong: "This output treats a[mid] == a[hi] like a[mid] > a[hi] and moves lo past mid, which can step over the minimum.", code: mut("eqAsGreater") },
        { tag: "rotated-min-wrong", whyWrong: "This output compares a[mid] with a[lo]. Only the comparison with a[hi] tells which side of mid holds the drop.", code: mut("vsLo") },
      ],
      explain: (answer) => `Greater means the drop is right of mid; smaller means it is at mid or to the left; equal is ambiguous, so the search discards just a[hi], which cannot be the only minimum. Output: ${answer}`,
    };
  },
};
