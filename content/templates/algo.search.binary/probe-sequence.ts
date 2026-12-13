/**
 * Random sorted arrays and keys; the program prints every probed index, then the result. Wrong options are
 * the outputs of programs with one classic mistake. Every mutation still shrinks the range on each probe, so
 * all of them terminate: loop condition lo < hi, midpoint rounded up, comparison reversed, 1-based positions.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "lt" | "roundup" | "reverse" | "onebased";

/** Same algorithm as the generated programs, used only to reject seeds whose mutants would coincide. */
function simulate(a: number[], x: number, mut: Mut): string {
  let lo = 0, hi = a.length - 1, found = -1;
  const mids: number[] = [];
  while (mut === "lt" ? lo < hi : lo <= hi) {
    const mid = mut === "roundup" ? lo + Math.floor((hi - lo + 1) / 2) : lo + Math.floor((hi - lo) / 2);
    mids.push(mut === "onebased" ? mid + 1 : mid);
    if (a[mid] === x) { found = mid; break; }
    const right = mut === "reverse" ? a[mid] > x : a[mid] < x;
    if (right) lo = mid + 1; else hi = mid - 1;
  }
  return `${mids.join(" ")} | ${found}`;
}

function makeCase(seed: number): { a: number[]; x: number; difficulty: Difficulty } | null {
  const r = prng(seed + 424242);
  const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
  const n = { easy: 7, medium: 10, hard: 13, exam_plus: r.int(15, 17) }[difficulty];
  const step = difficulty === "easy" ? 2 : 3;
  const pool = Array.from({ length: 40 }, (_, i) => (i + 1) * step);
  const a = r.shuffle(pool).slice(0, n).sort((p, q) => p - q);
  // easy/medium search a present key; hard/exam_plus search an absent key half of the time
  const absent = (difficulty === "hard" || difficulty === "exam_plus") && r.chance(0.5);
  const x = absent ? a[r.int(0, n - 1)] + 1 : a[r.int(0, n - 1)];
  const right = simulate(a, x, null);
  const outs = new Set((["lt", "roundup", "reverse", "onebased"] as const).map((m) => simulate(a, x, m)).filter((o) => o !== right));
  if (outs.size < 3) return null;
  return { a, x, difficulty };
}

function program(lang: Lang, a: number[], x: number, mut: Mut): string {
  const cond = mut === "lt" ? "lo < hi" : "lo <= hi";
  const midC = mut === "roundup" ? "lo + (hi - lo + 1) / 2" : "lo + (hi - lo) / 2";
  const midPy = mut === "roundup" ? "lo + (hi - lo + 1) // 2" : "(lo + hi) // 2";
  const goRight = mut === "reverse" ? "a[mid] > x" : "a[mid] < x";
  const shown = mut === "onebased" ? "mid + 1" : "mid";
  if (lang === "python") {
    return [
      `a = [${a.join(", ")}]`,
      `x = ${x}`,
      "lo, hi, found, probes = 0, len(a) - 1, -1, []",
      `while ${cond}:`,
      `    mid = ${midPy}`,
      `    probes.append(${shown})`,
      "    if a[mid] == x:",
      "        found = mid",
      "        break",
      `    if ${goRight}:`,
      "        lo = mid + 1",
      "    else:",
      "        hi = mid - 1",
      'print(*probes, "|", found)',
    ].join("\n");
  }
  if (lang === "java") {
    return [
      "public class Main {",
      "    public static void main(String[] args) {",
      `        int[] a = {${a.join(", ")}};`,
      `        int lo = 0, hi = a.length - 1, x = ${x}, found = -1;`,
      "        StringBuilder sb = new StringBuilder();",
      `        while (${cond}) {`,
      `            int mid = ${midC};`,
      `            sb.append(${shown}).append(' ');`,
      "            if (a[mid] == x) { found = mid; break; }",
      `            if (${goRight}) lo = mid + 1; else hi = mid - 1;`,
      "        }",
      '        System.out.println(sb + "| " + found);',
      "    }",
      "}",
    ].join("\n");
  }
  if (lang === "cpp") {
    return [
      "#include <iostream>",
      "#include <vector>",
      "int main() {",
      `    std::vector<int> a = {${a.join(", ")}};`,
      `    int lo = 0, hi = (int)a.size() - 1, x = ${x}, found = -1;`,
      `    while (${cond}) {`,
      `        int mid = ${midC};`,
      `        std::cout << ${shown} << ' ';`,
      "        if (a[mid] == x) { found = mid; break; }",
      `        if (${goRight}) lo = mid + 1; else hi = mid - 1;`,
      "    }",
      '    std::cout << "| " << found << std::endl;',
      "    return 0;",
      "}",
    ].join("\n");
  }
  return [
    "#include <stdio.h>",
    "int main(void) {",
    `    int a[] = {${a.join(", ")}};`,
    `    int lo = 0, hi = ${a.length - 1}, x = ${x}, found = -1;`,
    `    while (${cond}) {`,
    `        int mid = ${midC};`,
    `        printf("%d ", ${shown});`,
    "        if (a[mid] == x) { found = mid; break; }",
    `        if (${goRight}) lo = mid + 1; else hi = mid - 1;`,
    "    }",
    '    printf("| %d\\n", found);',
    "    return 0;",
    "}",
  ].join("\n");
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];
const WHY: Record<Exclude<Mut, null>, [string, string]> = {
  lt: ["bs-bounds-mixed", "This is what a loop condition of lo < hi produces: it stops when one element is left, without probing it."],
  roundup: ["off-by-one-bound", "This rounds the midpoint UP. Integer division rounds down: mid = lo + (hi − lo) / 2."],
  reverse: ["bs-bounds-mixed", "This moves the wrong way: when a[mid] < x the key can only be to the RIGHT, so lo = mid + 1."],
  onebased: ["zero-vs-one-indexing", "These are 1-based positions. Array indices (and mid) start at 0."],
};

export const template: Template = {
  id: "tpl-binary-search-probes",
  version: "1",
  nodeIds: ["algo.search.binary"],
  type: "output",
  subconcepts: ["binary-search-mid", "binary-search-bounds-update", "binary-search-probes"],
  languages: LANGS,
  seeds: 240,
  generate(seed) {
    const g = makeCase(seed);
    if (!g) return null;
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, g.a, g.x, null);
      lineTags[l] = tagLines(code[l]!, [["mid = ", "binary-search-mid"], ["lo = mid + 1", "binary-search-bounds-update"], ["while", "binary-search-loop-condition"], ["probes.append", "binary-search-probes"], ["sb.append", "binary-search-probes"], ['printf("%d "', "binary-search-probes"], ["std::cout << mid", "binary-search-probes"]]);
    }
    return {
      params: { a: g.a, x: g.x },
      stem: `The program binary-searches for ${g.x}. It prints every probed index (mid), then "|" and the result (-1 if not found). What does it print?`,
      difficulty: g.difficulty,
      watchedVars: ["lo", "hi", "mid"],
      code,
      lineTags,
      mutations: (Object.keys(WHY) as Exclude<Mut, null>[]).map((m) => ({ tag: WHY[m][0], whyWrong: WHY[m][1], code: Object.fromEntries(LANGS.map((l) => [l, program(l, g.a, g.x, m)])) })),
      explain: (answer) => `Start with lo = 0, hi = ${g.a.length - 1}. Each probe takes mid = lo + (hi − lo) / 2 (rounded down), compares a[mid] with ${g.x}, and keeps only the half that can still contain it (lo = mid + 1 or hi = mid − 1). ${answer.endsWith("| -1") ? `The range becomes empty, so ${g.x} is not present.` : "The search stops when a[mid] equals the key."} Output: ${answer}`,
    };
  },
};
