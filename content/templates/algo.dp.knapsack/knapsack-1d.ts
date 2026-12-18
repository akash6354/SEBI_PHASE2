/**
 * Output questions on 0/1 knapsack with a 1-D table: for each item, capacities are scanned from W DOWN to its
 * weight and dp[c] = max(dp[c], dp[c − w] + v). The program prints the best value and the whole dp array.
 * Wrong options are executed mutations: an upward capacity loop (an item can be reused — unbounded knapsack),
 * the skip option dropped (dp[c] = dp[c − w] + v whenever it fits), a greedy pass by value/weight ratio.
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "forward" | "noSkip" | "greedy" | "capIgnored" | "fractional";

function cLike(lang: Lang, w: number[], v: number[], W: number, mut: Mut): string {
  const n = w.length;
  const ind = lang === "java" ? "        " : "    ";
  const java = lang === "java";
  const loop = mut === "forward" ? "for (int c = w[i]; c <= W; c++)" : "for (int c = W; c >= w[i]; c--)";
  const upd = mut === "noSkip" ? "dp[c] = dp[c - w[i]] + v[i];" : "if (dp[c - w[i]] + v[i] > dp[c]) dp[c] = dp[c - w[i]] + v[i];";
  const greedy = [
    `int order[${n}];`.replace(`int order[${n}];`, java ? `int[] order = new int[${n}];` : `int order[${n}];`),
    `for (int i = 0; i < ${n}; i++) order[i] = i;`,
    `for (int a = 0; a < ${n}; a++) for (int b = a + 1; b < ${n}; b++) if (v[order[b]] * w[order[a]] > v[order[a]] * w[order[b]]) { int t = order[a]; order[a] = order[b]; order[b] = t; }`,
    "int cap = W, gbest = 0;",
    `for (int a = 0; a < ${n}; a++) if (w[order[a]] <= cap) { cap -= w[order[a]]; gbest += v[order[a]]; }`,
  ];
  const frac = [
    ...greedy.slice(0, 3),
    "double room = W, fbest = 0;",
    `for (int a = 0; a < ${n}; a++) { int k = order[a]; if (w[k] <= room) { room -= w[k]; fbest += v[k]; } else { fbest += v[k] * room / w[k]; room = 0; } }`,
    "int fint = (int) fbest;",
  ];
  const best = mut === "greedy" ? "gbest" : mut === "capIgnored" ? "vsum" : mut === "fractional" ? "fint" : "dp[W]";
  const pr = lang === "c"
    ? `printf("best=%d dp=", ${best}); for (int c = 0; c <= W; c++) printf(c ? ",%d" : "%d", dp[c]); printf("\\n");`
    : lang === "cpp"
      ? `std::cout << "best=" << ${best} << " dp="; for (int c = 0; c <= W; c++) std::cout << (c ? "," : "") << dp[c]; std::cout << std::endl;`
      : `StringBuilder s = new StringBuilder("best=" + ${best} + " dp="); for (int c = 0; c <= W; c++) s.append(c > 0 ? "," : "").append(dp[c]); System.out.println(s);`;
  const lines = [
    java ? `int[] w = {${w.join(", ")}}, v = {${v.join(", ")}};` : `int w[] = {${w.join(", ")}}, v[] = {${v.join(", ")}};`,
    `int W = ${W};`,
    java ? `int[] dp = new int[${W + 1}];` : `int dp[${W + 1}] = {0};`,
    `for (int i = 0; i < ${n}; i++) ${loop} ${upd}`,
    ...(mut === "greedy" ? greedy : []),
    ...(mut === "fractional" ? frac : []),
    ...(mut === "capIgnored" ? [`int vsum = 0; for (int i = 0; i < ${n}; i++) vsum += v[i];`] : []),
    pr,
  ];
  const body = lines.map((l) => ind + l).join("\n");
  return lang === "c" ? C_MAIN(body) : lang === "cpp" ? CPP_MAIN(body) : JAVA_MAIN(body);
}

function python(w: number[], v: number[], W: number, mut: Mut): string {
  const loop = mut === "forward" ? "    for c in range(w[i], W + 1):" : "    for c in range(W, w[i] - 1, -1):";
  const upd = mut === "noSkip" ? "        dp[c] = dp[c - w[i]] + v[i]" : "        dp[c] = max(dp[c], dp[c - w[i]] + v[i])";
  return [
    `w, v, W = [${w.join(", ")}], [${v.join(", ")}], ${W}`,
    "dp = [0] * (W + 1)",
    "for i in range(len(w)):",
    loop,
    upd,
    ...(mut === "greedy" ? ["cap = W", "gbest = 0", "for i in sorted(range(len(w)), key=lambda k: -v[k] / w[k]):", "    if w[i] <= cap:", "        cap -= w[i]", "        gbest += v[i]"] : []),
    ...(mut === "fractional" ? ["room, fbest = W, 0.0", "for i in sorted(range(len(w)), key=lambda k: -v[k] / w[k]):", "    take = min(w[i], room)", "    fbest += v[i] * take / w[i]", "    room -= take"] : []),
    `print(f"best={${mut === "greedy" ? "gbest" : mut === "capIgnored" ? "sum(v)" : mut === "fractional" ? "int(fbest)" : "dp[W]"}} dp=" + ",".join(map(str, dp)))`,
  ].join("\n");
}

function program(lang: Lang, w: number[], v: number[], W: number, mut: Mut): string {
  return lang === "python" ? python(w, v, W, mut) : cLike(lang, w, v, W, mut);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-knapsack-1d",
  version: "1",
  nodeIds: ["algo.dp.knapsack"],
  type: "output",
  subconcepts: ["knapsack-recurrence", "knapsack-table-fill", "knapsack-1d-reverse-loop"],
  languages: LANGS,
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 8181);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const n = { easy: 3, medium: 3, hard: 4, exam_plus: 4 }[difficulty];
    const w = Array.from({ length: n }, () => r.int(1, 5));
    const v = Array.from({ length: n }, () => r.int(2, 12));
    const W = r.int(5, 9);
    if (w.reduce((a, b) => a + b, 0) <= W) return null; // capacity must actually bind
    // ratios must be distinct so the greedy order (and Java/Python tie-breaking) is unambiguous
    const ratios = w.map((wi, i) => v[i] / wi);
    if (new Set(ratios.map((x) => x.toFixed(6))).size < n) return null;
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, w, v, W, null);
      lineTags[l] = tagLines(code[l]!, [["c = W; c >= w[i]", "knapsack-1d-reverse-loop"], ["range(W, w[i] - 1, -1)", "knapsack-1d-reverse-loop"], ["dp[c - w[i]] + v[i]", "knapsack-recurrence"], ["dp = [0]", "knapsack-table-fill"], ["dp[", "knapsack-table-fill"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, w, v, W, mm)]));
    return {
      params: { w, v, W },
      stem: `0/1 knapsack: weights ${w.join(", ")}, values ${v.join(", ")}, capacity ${W}. A 1-D table dp[0..${W}] is updated item by item, scanning capacity downward. The program prints the best value and the final dp array. What is printed?`,
      difficulty,
      watchedVars: ["dp", "c"],
      code,
      lineTags,
      mutations: [
        { tag: "knap-item-reused", whyWrong: "This output scans capacity upward, so dp[c − w] may already include the current item and the item gets reused (unbounded knapsack). 0/1 knapsack scans from W down.", code: mut("forward") },
        { tag: "knap-skip-case-dropped", whyWrong: "This output always takes the item when it fits. Each cell keeps the better of skipping the item (dp[c]) and taking it (dp[c − w] + v).", code: mut("noSkip") },
        { tag: "knap-greedy-ratio", whyWrong: "This best value comes from taking items greedily by value/weight ratio. Greedy is optimal only for the fractional knapsack; 0/1 needs the DP.", code: mut("greedy") },
        { tag: "knap-capacity-ignored", whyWrong: `This best value adds up every item. The total weight must stay within the capacity ${W}.`, code: mut("capIgnored") },
        { tag: "knap-fractional-confused", whyWrong: "This best value takes part of an item (the fractional knapsack). In 0/1 knapsack each item is taken whole or not at all.", code: mut("fractional") },
      ],
      explain: (answer) => "For each item, update dp[c] = max(dp[c], dp[c − w] + v) for c from W down to w, so each item is used at most once; dp[W] is the answer. Output: " + answer,
    };
  },
};
