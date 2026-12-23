/**
 * Output questions on rod cutting: best[L] = max over a first piece of length i (1..L) of price[i] + best[L - i],
 * pieces reusable. The program prints the best table best[1..n]. Wrong options are executed mutations: no cut
 * at all (best[L] = price[L]), each piece length used at most once (0/1 style), and at most one cut.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "noCut" | "bounded" | "oneCut";
type P = { price: number[] }; // price[0] unused (0)

function program(lang: Lang, p: P, m: Mut): string {
  const n = p.price.length - 1;
  if (lang === "python") {
    const fill = m === "noCut"
      ? ["for L in range(1, n + 1):", "    best[L] = price[L]"]
      : m === "bounded"
        ? ["for i in range(1, n + 1):", "    for L in range(n, i - 1, -1):", "        best[L] = max(best[L], best[L - i] + price[i])"]
        : m === "oneCut"
          ? ["for L in range(1, n + 1):", "    best[L] = max(price[i] + price[L - i] for i in range(1, L + 1))"]
          : ["for L in range(1, n + 1):", "    best[L] = max(price[i] + best[L - i] for i in range(1, L + 1))"];
    return [`price = [${p.price.join(", ")}]`, "n = len(price) - 1", "best = [0] * (n + 1)", ...fill, 'print(" ".join(map(str, best[1:])))'].join("\n");
  }
  const java = lang === "java";
  const mx = java ? "Math.max" : "std::max";
  const fill = m === "noCut"
    ? ["for (int L = 1; L <= n; L++) best[L] = price[L];"]
    : m === "bounded"
      ? [`for (int i = 1; i <= n; i++) for (int L = n; L >= i; L--) best[L] = ${mx}(best[L], best[L - i] + price[i]);`]
      : [`for (int L = 1; L <= n; L++) for (int i = 1; i <= L; i++) best[L] = ${mx}(best[L], price[i] + ${m === "oneCut" ? "price" : "best"}[L - i]);`];
  const lines = [
    java ? `int[] price = {${p.price.join(", ")}};` : `std::vector<int> price = {${p.price.join(", ")}};`,
    `int n = ${n};`,
    java ? "int[] best = new int[n + 1];" : "std::vector<int> best(n + 1, 0);",
    ...fill,
    java ? "StringBuilder s = new StringBuilder();" : "std::string s;",
    `for (int L = 1; L <= n; L++) ${java ? 's.append(L > 1 ? " " : "").append(best[L]);' : 's += (L > 1 ? " " : "") + std::to_string(best[L]);'}`,
    java ? "System.out.println(s);" : "std::cout << s << std::endl;",
  ];
  return java ? javaProg(lines) : cppProg(lines, "", "#include <algorithm>\n#include <iostream>\n#include <string>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-rod-table",
  version: "1",
  nodeIds: ["algo.dp.rod-cutting"],
  type: "output",
  subconcepts: ["rod-recurrence", "rod-unbounded", "rod-table"],
  languages: LANGS3,
  seeds: 110, // about 40% of the seeds separate all three mutants
  generate(seed) {
    const r = prng(seed + 3943);
    const difficulty = difficultyOf(seed);
    const n = { easy: 4, medium: 5, hard: 6, exam_plus: 7 }[difficulty];
    const price = [0];
    for (let i = 1; i <= n; i++) price.push(price[i - 1] + r.int(1, 6));
    const p: P = { price };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["price[i] + best[L - i]", "rod-recurrence"], ["for i in range(1, L + 1)", "rod-unbounded"], ["int i = 1; i <= L", "rod-unbounded"], ["best = [0]", "rod-table"], ["best(n + 1", "rod-table"], ["new int[n + 1]", "rod-table"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Rod cutting with prices ${price.slice(1).map((x, i) => `len ${i + 1}: ${x}`).join(", ")}. best[L] is the most money from a rod of length L, trying every first piece i and reusing piece lengths freely. The program prints best[1..${n}]. What is printed?`,
      difficulty,
      watchedVars: ["best", "L", "i"],
      code,
      lineTags,
      mutations: [
        { tag: "rod-no-cut", whyWrong: "This table never cuts: best[L] = price[L]. Cutting into smaller pieces can earn more.", code: mut("noCut") },
        { tag: "rod-bounded", whyWrong: "This table uses each piece length at most once (a 0/1 loop). Rod cutting may use the same length several times.", code: mut("bounded") },
        { tag: "rod-one-cut", whyWrong: "This table allows at most one cut (price[i] + price[L - i]). The remainder can itself be cut, so add best[L - i].", code: mut("oneCut") },
      ],
      explain: (answer) => `best[L] = max over i of price[i] + best[L - i], built from L = 1 up. Output: ${answer}`,
    };
  },
};
