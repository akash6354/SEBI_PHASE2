/**
 * Output questions on linear search: the first and last index of x, how many times it occurs, and a sentinel
 * search for an absent value y (y is placed in an extra slot at the end; reaching that slot means "not found",
 * reported as −1). Wrong options are executed mutations: last occurrence not updated after the first match,
 * comparisons counted instead of matches, 0 reported for "not found", the sentinel's index reported.
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "lastNotUpdated" | "countCmp" | "notFoundZero" | "sentinelIndex";

function cLike(lang: Lang, a: number[], x: number, y: number, mut: Mut): string {
  const n = a.length;
  const ind = lang === "java" ? "        " : "    ";
  const notFound = mut === "notFoundZero" ? "0" : mut === "sentinelIndex" ? "i" : "-1";
  const lines = [
    lang === "java" ? `int[] a = {${[...a, 0].join(", ")}};` : `int a[${n + 1}] = {${[...a, 0].join(", ")}};`,
    `int n = ${n}, x = ${x}, y = ${y}, first = -1, last = -1, count = 0;`,
    "for (int i = 0; i < n; i++) {",
    mut === "countCmp" ? "    count++;" : "",
    `    if (a[i] == x) { ${mut === "countCmp" ? "" : "count++; "}if (first == -1) first = i; ${mut === "lastNotUpdated" ? "if (last == -1) last = i;" : "last = i;"} }`,
    "}",
    "a[n] = y;",
    "int i = 0;",
    "while (a[i] != y) i++;",
    `int pos = (i == n) ? ${notFound} : i;`,
    lang === "c" ? 'printf("first=%d last=%d count=%d absent=%d\\n", first, last, count, pos);'
      : lang === "cpp" ? 'std::cout << "first=" << first << " last=" << last << " count=" << count << " absent=" << pos << std::endl;'
        : 'System.out.println("first=" + first + " last=" + last + " count=" + count + " absent=" + pos);',
  ].filter((l) => l !== "");
  const body = lines.map((l) => ind + l).join("\n");
  return lang === "c" ? C_MAIN(body) : lang === "cpp" ? CPP_MAIN(body) : JAVA_MAIN(body);
}

function python(a: number[], x: number, y: number, mut: Mut): string {
  const notFound = mut === "notFoundZero" ? "0" : mut === "sentinelIndex" ? "i" : "-1";
  return [
    `a = [${a.join(", ")}]`,
    `n, x, y = ${a.length}, ${x}, ${y}`,
    "first = last = -1",
    "count = 0",
    "for i in range(n):",
    ...(mut === "countCmp" ? ["    count += 1"] : []),
    "    if a[i] == x:",
    ...(mut === "countCmp" ? [] : ["        count += 1"]),
    "        if first == -1:",
    "            first = i",
    ...(mut === "lastNotUpdated" ? ["        if last == -1:", "            last = i"] : ["        last = i"]),
    "a.append(y)",
    "i = 0",
    "while a[i] != y:",
    "    i += 1",
    `pos = ${notFound} if i == n else i`,
    'print(f"first={first} last={last} count={count} absent={pos}")',
  ].join("\n");
}

function program(lang: Lang, a: number[], x: number, y: number, mut: Mut): string {
  return lang === "python" ? python(a, x, y, mut) : cLike(lang, a, x, y, mut);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-linear-occurrences",
  version: "1",
  nodeIds: ["ds.array.searching"],
  type: "output",
  subconcepts: ["linear-search-array", "search-first-last-occurrence", "sentinel-search", "count-occurrences"],
  languages: LANGS,
  seeds: 100,
  generate(seed) {
    const r = prng(seed + 4040);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const n = { easy: 6, medium: 7, hard: 8, exam_plus: 9 }[difficulty];
    const a = Array.from({ length: n }, () => r.int(1, 6));
    const counts = [1, 2, 3, 4, 5, 6].map((v) => a.filter((z) => z === v).length);
    const cands = [1, 2, 3, 4, 5, 6].filter((v, i) => counts[i] >= 2);
    if (cands.length === 0) return null;
    const x = cands[r.int(0, cands.length - 1)];
    const y = r.int(7, 9);
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, a, x, y, null);
      lineTags[l] = tagLines(code[l]!, [["first == -1", "search-first-last-occurrence"], ["last = i", "search-first-last-occurrence"], ["count", "count-occurrences"], ["a[n] = y", "sentinel-search"], ["a.append(y)", "sentinel-search"], ["a[i] == x", "linear-search-array"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, a, x, y, mm)]));
    return {
      params: { a, x, y },
      stem: `a = [${a.join(", ")}]. The program finds the first and last index of ${x} and how many times it occurs, then runs a sentinel search for ${y} (placed after the last element; landing on the sentinel means not found, reported as −1). What is printed?`,
      difficulty,
      watchedVars: ["first", "last", "count", "i"],
      code,
      lineTags,
      mutations: [
        { tag: "last-occurrence-not-updated", whyWrong: "This output keeps the first match as the last one. last must be updated on every match, so it ends at the final occurrence.", code: mut("lastNotUpdated") },
        { tag: "count-miscount", whyWrong: "This output counts comparisons (every element looked at). count should go up only when a[i] == x.", code: mut("countCmp") },
        { tag: "array-not-found-value", whyWrong: "This output reports 0 for a value that is not there. 0 is a valid index; not found is reported as −1.", code: mut("notFoundZero") },
        { tag: "sentinel-misread", whyWrong: "This output reports the sentinel's own position as a match. Stopping at index n means the loop only found the sentinel, so the value is absent (−1).", code: mut("sentinelIndex") },
      ],
      explain: (answer) => `first is set once at the first match, last at every match, and count increases on each match. The sentinel stops the loop at index ${a.length} because ${y} is absent, so the result is −1. Output: ${answer}`,
    };
  },
};
