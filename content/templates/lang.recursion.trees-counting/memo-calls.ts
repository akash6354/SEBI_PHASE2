/**
 * Output questions on how memoisation changes the call count of a branching recursion: t(n) = t(n−1) + t(n−2) +
 * c with t(0) = t(1) = 1. The plain version makes a call for every node of the recursion tree; the memoised one
 * computes each n once (later calls hit the cache, but still count as calls). The program prints the value, the
 * plain call count and the memoised call count. Wrong options are executed mutations: the memo checked but never
 * filled, cache hits not counted, and the recursion depth reported instead of the call count.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "memoNotFilled" | "hitsUncounted" | "depthNotCalls";
type P = { n: number; c: number };

function program(lang: Lang, p: P, m: Mut): string {
  if (lang === "python") {
    return [
      "plain = memo_calls = 0",
      "memo = {}",
      "def t(n, d=1):",
      "    global plain",
      `    plain ${m === "depthNotCalls" ? "= max(plain, d)" : "+= 1"}`,
      `    return 1 if n <= 1 else t(n - 1, d + 1) + t(n - 2, d + 1) + ${p.c}`,
      "def tm(n):",
      "    global memo_calls",
      ...(m === "hitsUncounted" ? [] : ["    memo_calls += 1"]),
      "    if n in memo:",
      "        return memo[n]",
      ...(m === "hitsUncounted" ? ["    memo_calls += 1"] : []),
      `    v = 1 if n <= 1 else tm(n - 1) + tm(n - 2) + ${p.c}`,
      ...(m === "memoNotFilled" ? [] : ["    memo[n] = v"]),
      "    return v",
      `print(t(${p.n}), plain, tm(${p.n}), memo_calls)`,
    ].join("\n");
  }
  const java = lang === "java";
  const st = java ? "    static " : "";
  const mx = java ? "Math.max" : "std::max";
  const helper = [
    `${st}long plain = 0, memoCalls = 0;`,
    java ? `    static long[] memo = new long[${p.n + 1}];` : `long memo[${p.n + 1}] = {0};`,
    `${st}long t(int n, int d) { ${m === "depthNotCalls" ? `plain = ${mx}(plain, (long) d);` : "plain++;"} return n <= 1 ? 1 : t(n - 1, d + 1) + t(n - 2, d + 1) + ${p.c}; }`,
    `${st}long tm(int n) { ${m === "hitsUncounted" ? "" : "memoCalls++; "}if (memo[n] != 0) return memo[n]; ${m === "hitsUncounted" ? "memoCalls++; " : ""}long v = n <= 1 ? 1 : tm(n - 1) + tm(n - 2) + ${p.c}; ${m === "memoNotFilled" ? "" : "memo[n] = v; "}return v; }`,
  ].join("\n");
  const lines = [`long a = t(${p.n}, 1), b = tm(${p.n});`, java ? 'System.out.println(a + " " + plain + " " + b + " " + memoCalls);' : 'std::cout << a << " " << plain << " " << b << " " << memoCalls << std::endl;'];
  return java ? javaProg(lines, helper) : cppProg(lines, helper, "#include <algorithm>\n#include <iostream>");
}

export const template: Template = {
  id: "tpl-memo-calls",
  version: "1",
  nodeIds: ["lang.recursion.trees-counting"],
  type: "output",
  subconcepts: ["recursion-tree", "count-calls", "multiple-recursion"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 9137);
    const difficulty = difficultyOf(seed);
    const [lo, hi] = { easy: [4, 6], medium: [6, 8], hard: [8, 11], exam_plus: [11, 14] }[difficulty];
    const p: P = { n: r.int(lo, hi), c: r.int(0, 3) };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["t(n - 1, d + 1) + t(n - 2, d + 1)", "multiple-recursion"], ["plain += 1", "count-calls"], ["plain++", "count-calls"], ["memo[n] = v", "recursion-tree"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `t(n) = t(n−1) + t(n−2) + ${p.c}, with t(0) = t(1) = 1. The program evaluates t(${p.n}) plainly, counting every call, and again with a memo (each call counts, including those answered from the memo). It prints the value, the plain call count, the memoised value and the memoised call count. What is printed?`,
      difficulty,
      watchedVars: ["n", "plain", "memo_calls"],
      code,
      lineTags,
      mutations: [
        { tag: "memo-not-stored", whyWrong: "This output never stores results in the memo, so the memoised version makes as many calls as the plain one. A memo helps only once computed values are saved.", code: mut("memoNotFilled") },
        { tag: "fib-calls-wrong", whyWrong: "This output leaves out the calls answered from the memo. They are still calls (they just return at once): each n from 2 up makes two calls, so the count is 2n − 1.", code: mut("hitsUncounted") },
        { tag: "recursion-depth-vs-calls", whyWrong: "This output reports the deepest level reached instead of the number of calls. The plain recursion tree is much wider than it is deep.", code: mut("depthNotCalls") },
      ],
      explain: (answer) => `Without a memo every node of the recursion tree is a call (the count grows like t itself); with a memo each value from 2 to ${p.n} is computed once, giving 2·${p.n} − 1 calls. Output: ${answer}`,
    };
  },
};
