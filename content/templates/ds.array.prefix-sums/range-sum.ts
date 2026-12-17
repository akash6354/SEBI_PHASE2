/**
 * Output questions on prefix sums: build p (p[0] = 0, p[i + 1] = p[i] + a[i]) and answer inclusive range
 * queries sum(a[l..r]) = p[r + 1] − p[l]. Wrong options are executed mutations of the index arithmetic and
 * of the accumulation.
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "rNoShift" | "bothShift" | "noAcc" | "rPlus";

function program(lang: Lang, a: number[], qs: [number, number][], mut: Mut): string {
  const n = a.length;
  const build = mut === "noAcc" ? "a[i]" : "p[i] + a[i]";
  const qExpr = (l: number, r: number) =>
    mut === "rNoShift" ? `p[${r}] - p[${l}]` : mut === "bothShift" ? `p[${r + 1}] - p[${l + 1}]` : mut === "rPlus" ? `p[${Math.min(r + 2, n)}] - p[${l}]` : `p[${r + 1}] - p[${l}]`;
  if (lang === "python") {
    return [
      `a = [${a.join(", ")}]`,
      `p = [0] * ${n + 1}`,
      `for i in range(${n}):`,
      `    p[i + 1] = ${build}`,
      `print(${qs.map(([l, r]) => qExpr(l, r)).join(", ")})`,
    ].join("\n");
  }
  const ind = lang === "java" ? "        " : "    ";
  const body = [
    lang === "java" ? `${ind}int[] a = {${a.join(", ")}};` : `${ind}int a[] = {${a.join(", ")}};`,
    lang === "java" ? `${ind}int[] p = new int[${n + 1}];` : `${ind}int p[${n + 1}] = {0};`,
    `${ind}for (int i = 0; i < ${n}; i++) p[i + 1] = ${build};`,
  ];
  const exprs = qs.map(([l, r]) => qExpr(l, r));
  if (lang === "c") { body.push(`${ind}printf("${exprs.map(() => "%d").join(" ")}\\n", ${exprs.join(", ")});`); return C_MAIN(body.join("\n")); }
  if (lang === "cpp") { body.push(`${ind}std::cout << ${exprs.map((e) => `(${e})`).join(' << " " << ')} << std::endl;`); return CPP_MAIN(body.join("\n")); }
  body.push(`${ind}System.out.println(${exprs.map((e) => `(${e})`).join(' + " " + ')});`);
  return JAVA_MAIN(body.join("\n"));
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-prefix-range-sum",
  version: "1",
  nodeIds: ["ds.array.prefix-sums"],
  type: "output",
  subconcepts: ["prefix-sum-build", "range-sum-query", "prefix-off-by-one"],
  languages: LANGS,
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 1313);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const n = { easy: 5, medium: 6, hard: 7, exam_plus: 8 }[difficulty];
    const a: number[] = [];
    for (let i = 0; i < n; i++) a.push(r.int(difficulty === "exam_plus" ? -5 : 1, 9));
    const nq = difficulty === "easy" ? 1 : 2;
    const qs: [number, number][] = [];
    for (let t = 0; t < nq; t++) {
      const l = r.int(0, n - 2), rr = r.int(l + 1, n - 1);
      qs.push([l, rr]);
    }
    if (qs.length === 2 && qs[0][0] === qs[1][0] && qs[0][1] === qs[1][1]) return null;
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, a, qs, null);
      lineTags[l] = tagLines(code[l]!, [["p[i + 1] =", "prefix-sum-build"], ["print(", "range-sum-query"], ["printf(", "range-sum-query"], ["std::cout", "range-sum-query"], ["System.out", "range-sum-query"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, a, qs, mm)]));
    const qtxt = qs.map(([l, rr]) => `sum of a[${l}..${rr}] (inclusive)`).join(" and ");
    return {
      params: { a, qs },
      stem: `a = [${a.join(", ")}]. The prefix array has p[0] = 0 and p[i + 1] = p[i] + a[i]. The program prints the ${qtxt}, computed from p. What is printed?`,
      difficulty,
      watchedVars: ["p"],
      code,
      lineTags,
      mutations: [
        { tag: "prefix-index-shift", whyWrong: "This output uses p[r] − p[l], which leaves out a[r]. With p[0] = 0, the inclusive sum is p[r + 1] − p[l].", code: mut("rNoShift") },
        { tag: "prefix-index-shift", whyWrong: "This output uses p[r + 1] − p[l + 1], which leaves out a[l].", code: mut("bothShift") },
        { tag: "prefix-not-accumulated", whyWrong: "This output builds p[i + 1] = a[i] without adding the running total, so p is not a prefix sum.", code: mut("noAcc") },
        { tag: "prefix-index-shift", whyWrong: "This output uses p[r + 2] − p[l] (capped at the end), adding one element too many on the right.", code: mut("rPlus") },
      ],
      explain: (answer) => `p = running totals with p[0] = 0, so sum(a[l..r]) = p[r + 1] − p[l]. Output: ${answer}`,
    };
  },
};
