/**
 * Output questions on leaving two nested loops at once when a pair (i, j) with i·j == T is found.
 *   Java: a labelled `break outer;` leaves both loops. C++: a flag checked by the outer loop. Python: the inner
 *   loop's `else` clause runs only when the inner loop was NOT broken; `else: continue` + `break` leaves both.
 * The program prints the pair found (or "none") and how many inner iterations ran. Wrong options are executed
 * mutations: a plain break (only the inner loop ends, so the search goes on and finds the LAST pair), and the
 * search never stopping at all; plus (Python) the for-else read as "runs when broken".
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "innerOnly" | "noStop" | "elseInverted";
type P = { A: number; B: number; T: number };

function program(lang: Lang, p: P, m: Mut): string {
  if (lang === "python") {
    const inner = m === "noStop"
      ? ["    for j in range(1, B + 1):", "        steps += 1", "        if i * j == T:", "            found = (i, j)"]
      : m === "innerOnly"
        ? ["    for j in range(1, B + 1):", "        steps += 1", "        if i * j == T:", "            found = (i, j)", "            break"]
        : m === "elseInverted"
          ? ["    for j in range(1, B + 1):", "        steps += 1", "        if i * j == T:", "            found = (i, j)", "            break", "    else:", "        break", "    continue"]
          : ["    for j in range(1, B + 1):", "        steps += 1", "        if i * j == T:", "            found = (i, j)", "            break", "    else:", "        continue", "    break"];
    return [`A, B, T = ${p.A}, ${p.B}, ${p.T}`, 'found, steps = "none", 0', "for i in range(1, A + 1):", ...inner, 'print(found if found == "none" else f"{found[0]},{found[1]}", steps)'].join("\n");
  }
  const java = lang === "java";
  const brk = m === "innerOnly" || m === "elseInverted" ? "break;" : m === "noStop" ? "" : java ? "break outer;" : "done = true; break;";
  const lines = [
    `int A = ${p.A}, B = ${p.B}, T = ${p.T}, steps = 0;`,
    java ? 'String found = "none";' : 'std::string found = "none";',
    ...(java ? [] : ["bool done = false;"]),
    `${java ? "outer:\n        " : ""}for (int i = 1; i <= A${java || m !== null ? "" : " && !done"}; i++)`,
    `    for (int j = 1; j <= B; j++) { steps++; if (i * j == T) { found = ${java ? 'i + "," + j' : 'std::to_string(i) + "," + std::to_string(j)'}; ${brk} } }`,
    ...(java ? [] : ["(void)done;"]),
    java ? 'System.out.println(found + " " + steps);' : 'std::cout << found << " " << steps << std::endl;',
  ];
  return java ? javaProg(lines) : cppProg(lines, "", "#include <iostream>\n#include <string>");
}

export const template: Template = {
  id: "tpl-find-pair-exit",
  version: "1",
  nodeIds: ["lang.control.nested-break-continue"],
  type: "output",
  subconcepts: ["labeled-break-java", "break-inner-only", "python-for-else", "nested-loop-count"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 8597);
    const difficulty = difficultyOf(seed);
    const A = r.int(3, 6), B = r.int(3, 6);
    const pairs: [number, number][] = [];
    for (let i = 1; i <= A; i++) for (let j = 1; j <= B; j++) pairs.push([i, j]);
    const prods = new Map<number, number>();
    for (const [i, j] of pairs) prods.set(i * j, (prods.get(i * j) ?? 0) + 1);
    const multi = [...prods].filter(([, c]) => c >= 2).map(([v]) => v);
    if (!multi.length) return null;
    const T = r.pick(multi); // at least two pairs give T, so first and last differ
    void difficulty;
    const p: P = { A, B, T };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["break outer", "labeled-break-java"], ["done = true", "break-inner-only"], ["    else:", "python-for-else"], ["steps", "nested-loop-count"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `For i = 1..${A} and j = 1..${B}, the program looks for the first pair with i·j = ${T}, counting inner iterations, and leaves BOTH loops when it finds one (Java: break outer; C++: a done flag; Python: for-else with continue/break). It prints the pair and the count. What is printed?`,
      difficulty: difficultyOf(seed),
      watchedVars: ["i", "j", "steps"],
      code,
      lineTags,
      mutations: [
        { tag: "break-exits-all", whyWrong: "This output uses a plain break, which leaves only the INNER loop; the outer loop carries on and the last matching pair wins. Leaving both loops needs a label, a flag or for-else.", code: mut("innerOnly") },
        { tag: "nested-search-no-stop", whyWrong: "This output never stops searching, so it ends on the last matching pair and counts every iteration. The search is meant to stop at the first match.", code: mut("noStop") },
        { tag: "for-else-misread", whyWrong: "Python: this output treats the loop's else as running when the loop WAS broken. A for loop's else runs only when the loop finished without break.", code: mut("elseInverted") },
      ],
      explain: (answer) => `The search scans row by row, so the first pair is the one with the smallest i; leaving both loops stops the count there. Output: ${answer}`,
    };
  },
};
