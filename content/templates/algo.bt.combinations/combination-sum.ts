/**
 * Output questions on combination sum: sorted candidates, each usable any number of times; go(start, left)
 * tries candidates from index start (so each combination is listed once, in non-decreasing order), recursing
 * with the SAME index to allow reuse and breaking out once a candidate exceeds what is left.
 * Wrong options are executed mutations: recursing with i + 1 (no reuse), restarting from index 0 (the same
 * multiset listed in several orders), and pruning with >= (exact fits cut off).
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "noReuse" | "fromZero" | "pruneGe";
type P = { c: number[]; T: number };

function program(lang: Lang, p: P, m: Mut): string {
  const next = m === "noReuse" ? "i + 1" : "i";
  const from = m === "fromZero" ? "0" : "start";
  const cmp = m === "pruneGe" ? ">=" : ">";
  if (lang === "python") {
    return [
      `c, T = [${p.c.join(", ")}], ${p.T}`,
      "cur, out = [], []",
      "def go(start, left):",
      "    if left == 0:",
      '        out.append("+".join(map(str, cur)))',
      "        return",
      `    for i in range(${from}, len(c)):`,
      `        if c[i] ${cmp} left:`,
      "            break",
      "        cur.append(c[i])",
      `        go(${next}, left - c[i])`,
      "        cur.pop()",
      "go(0, T)",
      'print(" ".join(out), len(out))',
    ].join("\n");
  }
  const java = lang === "java";
  const ind = java ? "    " : "";
  const st = java ? "static " : "";
  const fn = [
    java ? `${ind}static int[] c = {${p.c.join(", ")}};` : `std::vector<int> c = {${p.c.join(", ")}};`,
    java ? `${ind}static List<Integer> cur = new ArrayList<>();` : "std::vector<int> cur;",
    java ? `${ind}static List<String> out = new ArrayList<>();` : "std::vector<std::string> out;",
    `${ind}${st}void go(int start, int left) {`,
    `${ind}    if (left == 0) {`,
    java ? `${ind}        StringBuilder b = new StringBuilder(); for (int x : cur) b.append(b.length() > 0 ? "+" : "").append(x); out.add(b.toString());` : '        std::string b; for (int x : cur) b += (b.empty() ? "" : "+") + std::to_string(x); out.push_back(b);',
    `${ind}        return;`,
    `${ind}    }`,
    `${ind}    for (int i = ${from}; i < ${java ? "c.length" : "(int) c.size()"}; i++) {`,
    `${ind}        if (c[i] ${cmp} left) break;`,
    `${ind}        cur.${java ? "add" : "push_back"}(c[i]);`,
    `${ind}        go(${next}, left - c[i]);`,
    `${ind}        cur.${java ? "remove(cur.size() - 1)" : "pop_back()"};`,
    `${ind}    }`,
    `${ind}}`,
  ].join("\n");
  const lines = java
    ? [`go(0, ${p.T});`, 'System.out.println(String.join(" ", out) + " " + out.size());']
    : [`go(0, ${p.T});`, "for (const std::string &x : out) std::cout << x << \" \";", "std::cout << out.size() << std::endl;"];
  return java ? javaProg(lines, fn, "import java.util.ArrayList;\nimport java.util.List;") : cppProg(lines, fn, "#include <iostream>\n#include <string>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-combination-sum",
  version: "1",
  nodeIds: ["algo.bt.combinations"],
  type: "output",
  subconcepts: ["combinations-start-index", "combination-sum-reuse", "combination-pruning"],
  languages: LANGS3,
  seeds: 160, // the three-distinct-mutants filter keeps about a third of the seeds
  generate(seed) {
    const r = prng(seed + 5051);
    const difficulty = difficultyOf(seed);
    const pool = [2, 3, 4, 5, 6, 7];
    const c = r.shuffle(pool).slice(0, difficulty === "easy" ? 2 : 3).sort((x, y) => x - y);
    const T = { easy: r.int(6, 8), medium: r.int(7, 9), hard: r.int(8, 10), exam_plus: r.int(9, 11) }[difficulty];
    const sim = (m: Mut) => {
      const out: string[] = [], cur: number[] = [];
      const go = (start: number, left: number) => {
        if (left === 0) { out.push(cur.join("+")); return; }
        for (let i = m === "fromZero" ? 0 : start; i < c.length; i++) {
          if (m === "pruneGe" ? c[i] >= left : c[i] > left) break;
          cur.push(c[i]); go(m === "noReuse" ? i + 1 : i, left - c[i]); cur.pop();
        }
      };
      go(0, T);
      return out.join(" ") + " " + out.length;
    };
    const truth = sim(null);
    if (new Set((["noReuse", "fromZero", "pruneGe"] as Mut[]).map(sim).filter((o) => o !== truth)).size < 3) return null;
    const p: P = { c, T };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["range(start", "combinations-start-index"], ["int i = start", "combinations-start-index"], ["go(i, left", "combination-sum-reuse"], ["> left", "combination-pruning"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Combination sum: candidates [${c.join(", ")}] (sorted, each usable any number of times), target ${T}. go(start, left) tries candidates from index start, recurses with the same index, and stops the loop once a candidate exceeds left. The program prints each combination found (as a+b+...) and the count. What is printed?`,
      difficulty,
      watchedVars: ["start", "left", "cur"],
      code,
      lineTags,
      mutations: [
        { tag: "comb-reuse-wrong", whyWrong: "This output recurses with i + 1, so each candidate is used at most once. Recursing with the same i lets it repeat.", code: mut("noReuse") },
        { tag: "comb-start-index-ignored", whyWrong: "This output restarts the loop at index 0, so the same multiset appears in several orders (2+3 and 3+2). Starting at start keeps combinations non-decreasing.", code: mut("fromZero") },
        { tag: "prune-condition-wrong", whyWrong: "This output breaks when a candidate equals what is left, cutting off exact fits. Only a candidate GREATER than left can be pruned.", code: mut("pruneGe") },
      ],
      explain: (answer) => `Each combination is built in non-decreasing order: start never moves backwards, and recursing with i allows repeats. Output: ${answer}`,
    };
  },
};
