/**
 * Output questions on subset sum with a 1-D boolean table: ok[0] = true; for each number x, for s from T DOWN to
 * x: ok[s] |= ok[s - x]. The program prints every reachable sum up to T and whether T itself is reachable.
 * Wrong options are executed mutations: the sum loop run upwards (a number reused), ok[0] left false, and the
 * downward loop stopping one short (s > x), which never uses x on its own.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "upward" | "zeroFalse" | "shortLoop";
type P = { xs: number[]; T: number };

function program(lang: Lang, p: P, m: Mut): string {
  if (lang === "python") {
    const loop = m === "upward" ? "range(x, T + 1)" : m === "shortLoop" ? "range(T, x, -1)" : "range(T, x - 1, -1)";
    return [
      `xs, T = [${p.xs.join(", ")}], ${p.T}`,
      "ok = [False] * (T + 1)",
      `ok[0] = ${m === "zeroFalse" ? "False" : "True"}`,
      "for x in xs:",
      `    for s in ${loop}:`,
      "        if ok[s - x]:",
      "            ok[s] = True",
      "print(\" \".join(str(s) for s in range(T + 1) if ok[s]) or \"-\", ok[T])",
    ].join("\n");
  }
  const java = lang === "java";
  const loop = m === "upward" ? "for (int s = x; s <= T; s++)" : m === "shortLoop" ? "for (int s = T; s > x; s--)" : "for (int s = T; s >= x; s--)";
  const lines = [
    java ? `int[] xs = {${p.xs.join(", ")}};` : `std::vector<int> xs = {${p.xs.join(", ")}};`,
    `int T = ${p.T};`,
    java ? "boolean[] ok = new boolean[T + 1];" : "std::vector<bool> ok(T + 1, false);",
    `ok[0] = ${m === "zeroFalse" ? "false" : "true"};`,
    `for (int x : xs) ${loop} if (ok[s - x]) ok[s] = true;`,
    java ? "StringBuilder r = new StringBuilder();" : "std::string r;",
    `for (int s = 0; s <= T; s++) if (ok[s]) ${java ? 'r.append(r.length() > 0 ? " " : "").append(s);' : 'r += (r.empty() ? "" : " ") + std::to_string(s);'}`,
    java ? 'System.out.println((r.length() > 0 ? r.toString() : "-") + " " + ok[T]);' : 'std::cout << (r.empty() ? "-" : r) << " " << std::boolalpha << static_cast<bool>(ok[T]) << std::endl;',
  ];
  return java ? javaProg(lines) : cppProg(lines, "", "#include <iostream>\n#include <string>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-subset-reachable",
  version: "1",
  nodeIds: ["algo.dp.subset-sum"],
  type: "output",
  subconcepts: ["subset-sum-1d", "subset-sum-boolean-table"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 7151);
    const difficulty = difficultyOf(seed);
    const n = { easy: 2, medium: 3, hard: 3, exam_plus: 4 }[difficulty];
    const xs = Array.from({ length: n }, () => r.int(2, 7));
    const T = Math.min(xs.reduce((a, b) => a + b, 0) + r.int(-3, 2), 16);
    if (T < 4) return null;
    const p: P = { xs, T };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["ok[0] =", "subset-sum-boolean-table"], ["range(T, x - 1, -1)", "subset-sum-1d"], ["s >= x; s--", "subset-sum-1d"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Numbers [${xs.join(", ")}] (each usable at most once), target ${T}. ok[s] says whether some subset sums to s; ok[0] = true and each number updates s from ${T} down to the number. The program prints every reachable sum from 0 to ${T} and whether ${T} is reachable. What is printed?`,
      difficulty,
      watchedVars: ["ok", "x", "s"],
      code,
      lineTags,
      mutations: [
        { tag: "subset-item-reused", whyWrong: "This output scans sums upwards, so ok[s - x] may already include x and a number gets used twice. Scanning downwards uses each number at most once.", code: mut("upward") },
        { tag: "subset-zero-forgotten", whyWrong: "This output leaves ok[0] false. The empty subset makes sum 0 reachable, and every other sum is built from it.", code: mut("zeroFalse") },
        { tag: "subset-sum-range", whyWrong: "This output stops the loop at s > x, so ok[x] is never set from ok[0]: a number is never used on its own.", code: mut("shortLoop") },
      ],
      explain: (answer) => `Start with {0}; each number x adds x to every sum reachable so far (scanning downward so x is used once). Output: ${answer}`,
    };
  },
};
