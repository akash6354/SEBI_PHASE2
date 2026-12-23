/**
 * Output questions on the O(n²) LIS table: dp[i] = 1 + max(dp[j]) over j < i with a[j] < a[i]; the answer is
 * max(dp). The program prints dp and the answer. Wrong options are executed mutations: a[j] <= a[i]
 * (non-decreasing instead of strictly increasing), the answer read from dp[n-1], and a contiguous-run table
 * (longest increasing SUBARRAY).
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "nonStrict" | "last" | "subarray";
type P = { a: number[] };

function program(lang: Lang, p: P, m: Mut): string {
  const n = p.a.length;
  const lt = m === "nonStrict" ? "<=" : "<";
  if (lang === "python") {
    const fill = m === "subarray"
      ? ["for i in range(1, n):", "    if a[i - 1] < a[i]:", "        dp[i] = dp[i - 1] + 1"]
      : ["for i in range(n):", "    for j in range(i):", `        if a[j] ${lt} a[i] and dp[j] + 1 > dp[i]:`, "            dp[i] = dp[j] + 1"];
    return [`a = [${p.a.join(", ")}]`, "n = len(a)", "dp = [1] * n", ...fill, `ans = ${m === "last" ? "dp[-1]" : "max(dp)"}`, 'print(" ".join(map(str, dp)), "lis=" + str(ans))'].join("\n");
  }
  const java = lang === "java";
  const fill = m === "subarray"
    ? [`for (int i = 1; i < ${n}; i++) if (a[i - 1] < a[i]) dp[i] = dp[i - 1] + 1;`]
    : [`for (int i = 0; i < ${n}; i++) for (int j = 0; j < i; j++) if (a[j] ${lt} a[i] && dp[j] + 1 > dp[i]) dp[i] = dp[j] + 1;`];
  const lines = [
    java ? `int[] a = {${p.a.join(", ")}};` : `std::vector<int> a = {${p.a.join(", ")}};`,
    java ? `int[] dp = new int[${n}];` : `std::vector<int> dp(${n}, 1);`,
    ...(java ? ["Arrays.fill(dp, 1);"] : []),
    ...fill,
    `int ans = ${m === "last" ? `dp[${n - 1}]` : "0"};`,
    ...(m === "last" ? [] : ["for (int x : dp) if (x > ans) ans = x;"]),
    java ? "StringBuilder s = new StringBuilder();" : "std::string s;",
    `for (int x : dp) ${java ? 's.append(x).append(" ");' : 's += std::to_string(x) + " ";'}`,
    java ? 'System.out.println(s + "lis=" + ans);' : 'std::cout << s << "lis=" << ans << std::endl;',
  ];
  return java ? javaProg(lines, "", "import java.util.Arrays;") : cppProg(lines, "", "#include <iostream>\n#include <string>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-lis-n2",
  version: "1",
  nodeIds: ["algo.dp.lis"],
  type: "output",
  subconcepts: ["lis-n2", "lis-strict-vs-nondecreasing", "lis-table-values"],
  languages: LANGS3,
  seeds: 160, // about a quarter of the seeds separate all three mutants
  generate(seed) {
    const r = prng(seed + 8597);
    const difficulty = difficultyOf(seed);
    const n = { easy: 6, medium: 7, hard: 8, exam_plus: 9 }[difficulty];
    const a = Array.from({ length: n }, () => r.int(1, 9));
    if (new Set(a).size === n) a[r.int(1, n - 1)] = a[0]; // a repeated value makes strictness matter
    const p: P = { a };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["dp[j] + 1", "lis-n2"], ["a[j] < a[i]", "lis-strict-vs-nondecreasing"], ["dp = [1]", "lis-table-values"], ["dp(", "lis-table-values"], ["Arrays.fill(dp, 1)", "lis-table-values"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `a = [${a.join(", ")}]. dp[i] is the length of the longest strictly increasing subsequence ending at index i (dp[i] = 1 + max dp[j] over j < i with a[j] < a[i]). The program prints dp and the LIS length. What is printed?`,
      difficulty,
      watchedVars: ["dp", "i", "j"],
      code,
      lineTags,
      mutations: [
        { tag: "lis-strict-ignored", whyWrong: "This table lets equal values extend a subsequence (a[j] <= a[i]). A strictly increasing subsequence needs a[j] < a[i].", code: mut("nonStrict") },
        { tag: "lis-answer-last", whyWrong: "This output reports dp[n-1], the best subsequence ending at the LAST element. The LIS can end anywhere, so the answer is max(dp).", code: mut("last") },
        { tag: "lis-subarray-confused", whyWrong: "This table counts increasing runs of ADJACENT elements (a subarray). A subsequence may skip elements.", code: mut("subarray") },
      ],
      explain: (answer) => `For each i, dp[i] extends the best dp[j] with a smaller value before it; the answer is the largest entry. Output: ${answer}`,
    };
  },
};
