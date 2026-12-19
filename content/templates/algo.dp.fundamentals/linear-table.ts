/**
 * Output questions on filling a 1-D DP table bottom-up: t[0], t[1] are given and t[i] = a·t[i−1] + b·t[i−2] (+ c).
 * The program prints t[n]. Wrong options come from misreadings of the table: reading t[n−1] or t[n+1]
 * (off-by-one on the state index), swapping the coefficients of the two previous entries, or swapping the base
 * cases. The correct output comes from execution; each wrong option is a literal program printing what a
 * learner with that misreading predicts.
 */
import { prng, tagLines, CPP_MAIN, C_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type P = { t0: number; t1: number; a: number; b: number; c: number; n: number };

function table(p: P, len: number, swapCoef = false, swapBase = false): number[] {
  const t = [swapBase ? p.t1 : p.t0, swapBase ? p.t0 : p.t1];
  const [a, b] = swapCoef ? [p.b, p.a] : [p.a, p.b];
  for (let i = 2; i <= len; i++) t.push(a * t[i - 1] + b * t[i - 2] + p.c);
  return t;
}

function expr(lang: Lang, p: P): string {
  const parts = [`${p.a} * t[i - 1]`, `${p.b} * t[i - 2]`];
  if (p.c) parts.push(String(p.c));
  return parts.join(" + ");
}

function program(lang: Lang, p: P): string {
  const n = p.n;
  if (lang === "python")
    return [`n = ${n}`, "t = [0] * (n + 1)", `t[0], t[1] = ${p.t0}, ${p.t1}`, "for i in range(2, n + 1):", `    t[i] = ${expr(lang, p)}`, "print(t[n])"].join("\n");
  if (lang === "java")
    return JAVA_MAIN([`        int n = ${n};`, "        long[] t = new long[n + 1];", `        t[0] = ${p.t0};`, `        t[1] = ${p.t1};`, `        for (int i = 2; i <= n; i++) t[i] = ${expr(lang, p)};`, "        System.out.println(t[n]);"].join("\n"));
  if (lang === "cpp")
    return CPP_MAIN([`    const int n = ${n};`, "    long long t[n + 1];", `    t[0] = ${p.t0};`, `    t[1] = ${p.t1};`, `    for (int i = 2; i <= n; i++) t[i] = ${expr(lang, p)};`, "    std::cout << t[n] << std::endl;"].join("\n"));
  return C_MAIN([`    long long t[${n + 1}];`, `    int n = ${n};`, `    t[0] = ${p.t0};`, `    t[1] = ${p.t1};`, `    for (int i = 2; i <= n; i++) t[i] = ${expr(lang, p)};`, "    printf(\"%lld\\n\", t[n]);"].join("\n"));
}

function literal(lang: Lang, text: string): string {
  if (lang === "python") return `print(${text})`;
  if (lang === "java") return JAVA_MAIN(`        System.out.println(${text}L);`);
  if (lang === "cpp") return CPP_MAIN(`    std::cout << ${text}LL << std::endl;`);
  return C_MAIN(`    printf("%lld\\n", ${text}LL);`);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-dp-linear-table",
  version: "1",
  nodeIds: ["algo.dp.fundamentals"],
  type: "output",
  subconcepts: ["tabulation", "dp-state-definition", "fib-dp"],
  languages: LANGS,
  seeds: 80,
  generate(seed) {
    const r = prng(seed + 7741);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const p: P = {
      t0: r.int(0, 3),
      t1: r.int(1, 4),
      a: difficulty === "easy" ? 1 : r.int(1, 3),
      b: difficulty === "easy" ? 1 : r.int(1, 2),
      c: difficulty === "exam_plus" ? r.int(1, 3) : 0,
      n: { easy: r.int(5, 7), medium: r.int(5, 7), hard: r.int(6, 8), exam_plus: r.int(6, 8) }[difficulty],
    };
    if (p.t0 === p.t1) return null;
    const t = table(p, p.n + 1);
    const truth = t[p.n];
    const cands = [
      { tag: "dp-base-wrong", whyWrong: `This output is t[${p.n - 1}]; the program prints t[n] with n = ${p.n}, one step further.`, v: t[p.n - 1] },
      { tag: "dp-base-wrong", whyWrong: `This output is t[${p.n + 1}]; the table stops at index n = ${p.n}.`, v: t[p.n + 1] },
      { tag: "dp-recurrence-wrong", whyWrong: `This output swaps the coefficients of t[i − 1] and t[i − 2].`, v: table(p, p.n, true)[p.n] },
      { tag: "dp-base-wrong", whyWrong: `This output swaps the two base cases: t[0] = ${p.t0} and t[1] = ${p.t1}.`, v: table(p, p.n, false, true)[p.n] },
    ];
    const seen = new Set([truth]);
    const mutations = [];
    for (const m of cands) {
      if (seen.has(m.v)) continue;
      seen.add(m.v);
      mutations.push({ tag: m.tag, whyWrong: m.whyWrong, code: Object.fromEntries(LANGS.map((l) => [l, literal(l, String(m.v))])) });
    }
    if (mutations.length < 3) return null;
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, p);
      lineTags[l] = tagLines(code[l]!, [[`* t[i - 1]`, "fib-dp"], [`t[0]`, "dp-state-definition"], ["for ", "tabulation"]]);
    }
    const rule = `t[i] = ${p.a === 1 ? "" : p.a + "·"}t[i−1] + ${p.b === 1 ? "" : p.b + "·"}t[i−2]${p.c ? ` + ${p.c}` : ""}`;
    return {
      params: p,
      stem: `The table starts with t[0] = ${p.t0}, t[1] = ${p.t1} and fills ${rule} bottom-up. What does the program print?`,
      difficulty,
      watchedVars: ["t"],
      code,
      lineTags,
      mutations,
      explain: () => `Filling the table in order: ${t.slice(0, p.n + 1).join(", ")}. The last entry, t[${p.n}], is ${truth}.`,
    };
  },
};
