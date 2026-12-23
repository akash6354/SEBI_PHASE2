/**
 * Output questions on jump search over a sorted array: step = floor(sqrt(n)); jump while the last element of
 * the current block is < x, then scan the block linearly. The program prints the block-end indices probed in
 * the jump phase, the number of linear comparisons and the index found (-1 if absent).
 * Wrong options are executed mutations: a step of n/2, the jump test using <= (jumping past a block that ends
 * with x), and the linear scan starting one past the block start.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "halfStep" | "leJump" | "skipStart";
type P = { a: number[]; x: number };

function program(lang: Lang, p: P, m: Mut): string {
  const n = p.a.length;
  const step = m === "halfStep" ? `${Math.floor(n / 2)}` : `${Math.floor(Math.sqrt(n))}`;
  const cmp = m === "leJump" ? "<=" : "<";
  const start = m === "skipStart" ? "prev + 1" : "prev";
  if (lang === "python") {
    return [
      `a, x = [${p.a.join(", ")}], ${p.x}`,
      `n, step = len(a), ${step}`,
      "prev, cur, probes = 0, step, []",
      `while cur - 1 < n and a[cur - 1] ${cmp} x:`,
      "    probes.append(cur - 1)",
      "    prev, cur = cur, cur + step",
      "if cur - 1 < n:",
      "    probes.append(cur - 1)",
      "found, lin = -1, 0",
      `for i in range(${start}, min(cur, n)):`,
      "    lin += 1",
      "    if a[i] == x:",
      "        found = i",
      "        break",
      'print("probes=" + ",".join(map(str, probes)), "lin=" + str(lin), "at=" + str(found))',
    ].join("\n");
  }
  const java = lang === "java";
  const lines = [
    java ? `int[] a = {${p.a.join(", ")}};` : `std::vector<int> a = {${p.a.join(", ")}};`,
    `int x = ${p.x}, n = ${n}, step = ${step};`,
    "int prev = 0, cur = step, found = -1, lin = 0;",
    java ? "StringBuilder probes = new StringBuilder();" : "std::string probes;",
    `while (cur - 1 < n && a[cur - 1] ${cmp} x) { ${java ? 'probes.append(probes.length() > 0 ? "," : "").append(cur - 1);' : 'probes += (probes.empty() ? "" : ",") + std::to_string(cur - 1);'} prev = cur; cur += step; }`,
    `if (cur - 1 < n) ${java ? 'probes.append(probes.length() > 0 ? "," : "").append(cur - 1);' : 'probes += (probes.empty() ? "" : ",") + std::to_string(cur - 1);'}`,
    `for (int i = ${start}; i < ${java ? "Math.min(cur, n)" : "std::min(cur, n)"}; i++) { lin++; if (a[i] == x) { found = i; break; } }`,
    java ? 'System.out.println("probes=" + probes + " lin=" + lin + " at=" + found);' : 'std::cout << "probes=" << probes << " lin=" << lin << " at=" << found << std::endl;',
  ];
  return java ? javaProg(lines) : cppProg(lines, "", "#include <algorithm>\n#include <iostream>\n#include <string>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-jump-probes",
  version: "1",
  nodeIds: ["algo.search.jump-interp"],
  type: "trace",
  subconcepts: ["jump-search-sqrt", "search-comparison"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 7213);
    const difficulty = difficultyOf(seed);
    const n = { easy: 9, medium: 10, hard: 12, exam_plus: 16 }[difficulty];
    const a: number[] = [];
    let v = r.int(1, 4);
    for (let i = 0; i < n; i++) { a.push(v); v += r.int(1, 4); }
    const step = Math.floor(Math.sqrt(n));
    // x sits at the start of a block so the skipped-start mutant misses it; sometimes it ends a block
    const blockStarts = Array.from({ length: Math.floor(n / step) }, (_, b) => b * step).filter((i) => i > 0);
    const xi = r.chance(0.5) ? r.pick(blockStarts) : Math.min(n - 1, r.pick(blockStarts) + step - 1);
    const x = a[xi];
    const p: P = { a, x };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [[`step = ${step}`, "jump-search-sqrt"], ["lin += 1", "search-comparison"], ["lin++", "search-comparison"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Jump search for x = ${x} in the sorted array [${a.join(", ")}] (n = ${n}, step = ⌊√n⌋ = ${step}). It jumps while the last element of the current block is < x, then scans that block from its start. The program prints the block-end indices probed, the number of linear comparisons, and the index found. What is printed?`,
      difficulty,
      watchedVars: ["prev", "cur", "lin"],
      code,
      lineTags,
      mutations: [
        { tag: "jump-size-wrong", whyWrong: `This trace jumps by n/2 = ${Math.floor(n / 2)}. Jump search uses blocks of ⌊√n⌋ = ${step}, which balances jumps against the final scan.`, code: mut("halfStep") },
        { tag: "off-by-one-bound", whyWrong: "This trace keeps jumping while the block end is <= x, so it passes the block that ends with x. The jump stops once the block end is >= x.", code: mut("leJump") },
        { tag: "jump-block-start-skipped", whyWrong: "This trace starts the linear scan one past the block start, so x at the first position of the block is missed.", code: mut("skipStart") },
      ],
      explain: (answer) => `With step ${step}, the jump phase checks indices ${step - 1}, ${2 * step - 1}, ... until a block end is >= x; then the block is scanned from its first index. Output: ${answer}`,
    };
  },
};
