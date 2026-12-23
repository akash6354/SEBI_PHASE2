/**
 * Output questions on integer square root by binary search over the answer: the largest r with r·r <= n. Search
 * lo = 0, hi = n; while lo < hi: mid = (lo + hi + 1) / 2 (rounded UP so the loop always makes progress); if
 * mid·mid <= n then lo = mid else hi = mid − 1. The program prints the result and the probes. Wrong options are
 * executed mutations: the first r with r·r >= n returned instead (a ceiling), the search space capped at n / 2
 * (wrong for n < 4), and the probe count off because hi starts at n + 1.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "ceiling" | "halfSpace" | "hiPlusOne";
type P = { n: number };

function program(lang: Lang, p: P, m: Mut): string {
  const hi = m === "halfSpace" ? "n / 2" : m === "hiPlusOne" ? "n + 1" : "n";
  if (lang === "python") {
    const body = m === "ceiling"
      ? ["while lo < hi:", "    mid = (lo + hi) // 2", "    probes.append(mid)", "    if mid * mid >= n:", "        hi = mid", "    else:", "        lo = mid + 1"]
      : ["while lo < hi:", "    mid = (lo + hi + 1) // 2", "    probes.append(mid)", "    if mid * mid <= n:", "        lo = mid", "    else:", "        hi = mid - 1"];
    return [`n = ${p.n}`, `lo, hi, probes = 0, ${hi.replace("/", "//")}, []`, ...body, 'print(lo, ",".join(map(str, probes)))'].join("\n");
  }
  const java = lang === "java";
  const step = m === "ceiling"
    ? "long mid = (lo + hi) / 2; rec(mid); if (mid * mid >= n) hi = mid; else lo = mid + 1;"
    : "long mid = (lo + hi + 1) / 2; rec(mid); if (mid * mid <= n) lo = mid; else hi = mid - 1;";
  const lines = [
    `long n = ${p.n}, lo = 0, hi = ${hi};`,
    java ? "StringBuilder pr = new StringBuilder();" : "std::string pr;",
    `while (lo < hi) { ${step.replace(/rec\(mid\);/, java ? 'pr.append(pr.length() > 0 ? "," : "").append(mid);' : 'pr += (pr.empty() ? "" : ",") + std::to_string(mid);')} }`,
    java ? 'System.out.println(lo + " " + pr);' : 'std::cout << lo << " " << pr << std::endl;',
  ];
  return java ? javaProg(lines) : cppProg(lines, "", "#include <iostream>\n#include <string>");
}

export const template: Template = {
  id: "tpl-int-sqrt",
  version: "1",
  nodeIds: ["algo.search.on-answer"],
  type: "output",
  subconcepts: ["integer-sqrt", "search-space-bounds", "monotone-predicate"],
  languages: LANGS3,
  seeds: 150, // the hi + 1 mutant often gives the correct answer, so only about 40% of instances pass the pool build
  generate(seed) {
    const r = prng(seed + 4561);
    const difficulty = difficultyOf(seed);
    const n = r.int({ easy: 5, medium: 20, hard: 60, exam_plus: 200 }[difficulty], { easy: 30, medium: 80, hard: 300, exam_plus: 2000 }[difficulty]);
    if (Number.isInteger(Math.sqrt(n))) return null; // a perfect square would make floor and ceiling agree
    const p: P = { n };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["mid * mid <= n", "monotone-predicate"], ["(lo + hi + 1)", "integer-sqrt"], ["hi = 0, n", "search-space-bounds"], ["lo = 0, hi = n;", "search-space-bounds"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Integer square root of ${n} by binary search on the answer: lo = 0, hi = ${n}; while lo < hi, mid = (lo + hi + 1) / 2; if mid·mid <= ${n} then lo = mid, else hi = mid − 1. The program prints the result and every mid probed. What is printed?`,
      difficulty,
      watchedVars: ["lo", "hi", "mid"],
      code,
      lineTags,
      mutations: [
        { tag: "answer-first-vs-last", whyWrong: "This output searches for the FIRST r with r·r >= n, which is the ceiling of the square root. The question asks for the LAST r with r·r <= n.", code: mut("ceiling") },
        { tag: "search-space-bounds-wrong", whyWrong: "This output starts with hi = n / 2. Every probe is then different, and for small n the answer can even lie outside the range; hi = n is always safe.", code: mut("halfSpace") },
        { tag: "monotone-predicate-misused", whyWrong: "This output starts the range at n + 1, which is not a possible answer; the probes shift although the result is the same.", code: mut("hiPlusOne") },
      ],
      explain: (answer) => `The predicate mid·mid <= ${n} is true up to ⌊√${n}⌋ = ${Math.floor(Math.sqrt(n))} and false after, so the search keeps the last true value. Output: ${answer}`,
    };
  },
};
