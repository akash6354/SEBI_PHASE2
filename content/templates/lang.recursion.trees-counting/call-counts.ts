/**
 * Output questions on recursion trees: one of three recursive functions is run with a global call counter, and
 * the result and the number of calls are printed:
 *   fib(n) = fib(n−1) + fib(n−2), fib(0) = 0, fib(1) = 1;
 *   dup(n) = dup(n−1) + dup(n−1), dup(0) = 1;
 *   half(n) = half(n/2) + half(n/2) + 1 (integer division), half(n) = 1 for n <= 1.
 * Wrong options are executed mutations: memoisation (the repeated subtrees pruned), the maximum depth counted
 * instead of calls, the base case shifted by one.
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type F = "fib" | "dup" | "half";
type Mut = null | "memo" | "depth" | "baseShift";

function bodyExpr(f: F, call: (arg: string) => string): string {
  return f === "fib" ? `${call("n - 1")} + ${call("n - 2")}` : f === "dup" ? `${call("n - 1")} + ${call("n - 1")}` : `${call("n / 2")} + ${call("n / 2")} + 1`;
}

function baseTest(f: F, mut: Mut): [string, string] {
  if (f === "fib") return [mut === "baseShift" ? "n <= 2" : "n < 2", mut === "baseShift" ? "1" : "n"];
  if (f === "dup") return [mut === "baseShift" ? "n <= 1" : "n == 0", "1"];
  return [mut === "baseShift" ? "n <= 2" : "n <= 1", "1"];
}

function cLike(lang: Lang, f: F, n: number, mut: Mut): string {
  const st = lang === "java" ? "static " : "";
  const [test, val] = baseTest(f, mut);
  const memo = mut === "memo";
  const depth = mut === "depth";
  const fn = [
    `${st}int calls = 0, cur = 0;`,
    ...(memo ? [`${st}${lang === "java" ? "int[] memo = new int[64];" : "int memo[64] = {0};"}`] : []),
    `${st}int g(int n) {`,
    depth ? "    cur++; if (cur > calls) calls = cur;" : "    calls++;",
    memo ? "    if (memo[n] != 0) return memo[n] - 1;" : "",
    `    int r = (${test}) ? ${val} : ${bodyExpr(f, (a) => `g(${a})`)};`,
    memo ? "    memo[n] = r + 1;" : "",
    depth ? "    cur--;" : "",
    "    return r;",
    "}",
  ].filter((x) => x !== "").map((x) => (lang === "java" ? "    " + x : x)).join("\n");
  const pr = lang === "c" ? 'printf("result=%d calls=%d\\n", r, calls);' : lang === "cpp" ? 'std::cout << "result=" << r << " calls=" << calls << std::endl;' : 'System.out.println("result=" + r + " calls=" + calls);';
  const ind = lang === "java" ? "        " : "    ";
  const body = [`${ind}int r = g(${n});`, `${ind}${pr}`].join("\n");
  if (lang === "java") return JAVA_MAIN(body, fn);
  return lang === "c" ? C_MAIN(body, fn) : CPP_MAIN(body, fn);
}

function python(f: F, n: number, mut: Mut): string {
  const [test, val] = baseTest(f, mut);
  const pyBody = bodyExpr(f, (a) => `g(${a.replace("/", "//")})`);
  return [
    "calls = cur = 0",
    ...(mut === "memo" ? ["memo = {}"] : []),
    "def g(n):",
    "    global calls, cur",
    mut === "depth" ? "    cur += 1\n    calls = max(calls, cur)" : "    calls += 1",
    ...(mut === "memo" ? ["    if n in memo:", "        return memo[n]"] : []),
    `    r = ${val} if ${test.replace("==", "==")} else ${pyBody}`,
    ...(mut === "memo" ? ["    memo[n] = r"] : []),
    ...(mut === "depth" ? ["    cur -= 1"] : []),
    "    return r",
    `r = g(${n})`,
    'print(f"result={r} calls={calls}")',
  ].join("\n");
}

function program(lang: Lang, f: F, n: number, mut: Mut): string {
  return lang === "python" ? python(f, n, mut) : cLike(lang, f, n, mut);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-call-counts",
  version: "1",
  nodeIds: ["lang.recursion.trees-counting"],
  type: "output",
  subconcepts: ["recursion-tree", "count-calls", "multiple-recursion"],
  languages: LANGS,
  seeds: 60,
  generate(seed) {
    const r = prng(seed + 2718);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const f = (["fib", "dup", "half"] as const)[r.int(0, 2)];
    const n = f === "fib" ? r.int(4, difficulty === "easy" ? 6 : 9) : f === "dup" ? r.int(3, difficulty === "easy" ? 4 : 6) : r.int(5, difficulty === "easy" ? 9 : 30);
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, f, n, null);
      lineTags[l] = tagLines(code[l]!, [["calls++", "count-calls"], ["calls += 1", "count-calls"], ["g(n - 1)", "multiple-recursion"], ["g(n / 2)", "recursion-tree"], ["g(n // 2)", "recursion-tree"]]);
    }
    const desc = f === "fib" ? "fib(n) = fib(n−1) + fib(n−2), fib(0) = 0, fib(1) = 1" : f === "dup" ? "g(n) = g(n−1) + g(n−1), g(0) = 1" : "g(n) = g(n/2) + g(n/2) + 1 (integer division), g(n) = 1 for n ≤ 1";
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, f, n, mm)]));
    return {
      params: { f, n },
      stem: `${desc}. Every call (including base cases) increments calls. g(${n}) is evaluated. What is printed?`,
      difficulty,
      watchedVars: ["n", "calls"],
      code,
      lineTags,
      mutations: [
        { tag: "recursion-tree-pruned", whyWrong: "This output counts each distinct argument only once, as if results were cached. Without memoisation every repeated subtree is recomputed and every call counts.", code: mut("memo") },
        { tag: "recursion-depth-vs-calls", whyWrong: "This output reports the deepest level of the recursion. The counter counts every call in the whole tree, not its height.", code: mut("depth") },
        { tag: "recursion-base-case", whyWrong: "This output stops one level early, changing both the result and the number of calls. Use the base case exactly as written.", code: mut("baseShift") },
      ],
      explain: (answer) => "Draw the recursion tree: every node is one call (leaves are base cases). Naive fib(n) makes 2·fib(n+1) − 1 calls; g(n−1) + g(n−1) makes 2^(n+1) − 1; the halving version makes about 2n calls. Output: " + answer,
    };
  },
};
