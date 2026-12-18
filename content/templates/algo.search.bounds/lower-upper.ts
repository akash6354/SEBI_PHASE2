/**
 * Output questions on lower bound (first index with a[i] >= x) and upper bound (first index with a[i] > x)
 * on a sorted array with duplicates, and count = upper − lower. Some instances use an absent x (both bounds
 * equal the insertion point). Wrong options are executed mutations: comparisons swapped, count + 1, upper bound
 * read as the last occurrence, plain binary search stopping at any match, −1 returned when absent.
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "swapped" | "plusOne" | "hiIsLast" | "anyMatch" | "absentNeg";

function cLike(lang: Lang, a: number[], x: number, mut: Mut): string {
  const ind = lang === "java" ? "        " : "    ";
  const c1 = mut === "swapped" ? "<=" : "<";
  const c2 = mut === "swapped" ? "<" : "<=";
  const first = mut === "anyMatch"
    ? [
      "int L = -1;",
      "lo = 0; hi = n - 1;",
      "while (lo <= hi) {",
      "    int mid = lo + (hi - lo) / 2;",
      "    if (a[mid] == x) { L = mid; break; }",
      "    else if (a[mid] < x) lo = mid + 1;",
      "    else hi = mid - 1;",
      "}",
    ]
    : [
      "lo = 0; hi = n;",
      "while (lo < hi) {",
      "    int mid = lo + (hi - lo) / 2;",
      `    if (a[mid] ${c1} x) lo = mid + 1;`,
      "    else hi = mid;",
      "}",
      "int L = lo;",
    ];
  const U = mut === "hiIsLast" ? "U - 1" : "U";
  const cnt = mut === "plusOne" ? "U - L + 1" : mut === "hiIsLast" ? "U - 1 - L" : "U - L";
  const pr = lang === "c" ? `printf("lower=%d upper=%d count=%d\\n", L, ${U}, ${cnt});`
    : lang === "cpp" ? `std::cout << "lower=" << L << " upper=" << (${U}) << " count=" << (${cnt}) << std::endl;`
      : `System.out.println("lower=" + L + " upper=" + (${U}) + " count=" + (${cnt}));`;
  const body = [
    lang === "java" ? `int[] a = {${a.join(", ")}};` : `int a[] = {${a.join(", ")}};`,
    `int n = ${a.length}, x = ${x}, lo, hi;`,
    ...first,
    "lo = 0; hi = n;",
    "while (lo < hi) {",
    "    int mid = lo + (hi - lo) / 2;",
    `    if (a[mid] ${c2} x) lo = mid + 1;`,
    "    else hi = mid;",
    "}",
    "int U = lo;",
    ...(mut === "absentNeg" ? ["if (L == n || a[L] != x) { L = -1; U = -1; }"] : []),
    pr,
  ].map((s) => ind + s).join("\n");
  return lang === "c" ? C_MAIN(body) : lang === "cpp" ? CPP_MAIN(body) : JAVA_MAIN(body);
}

function python(a: number[], x: number, mut: Mut): string {
  const c1 = mut === "swapped" ? "<=" : "<";
  const c2 = mut === "swapped" ? "<" : "<=";
  const first = mut === "anyMatch"
    ? [
      "L = -1",
      "lo, hi = 0, n - 1",
      "while lo <= hi:",
      "    mid = (lo + hi) // 2",
      "    if a[mid] == x:",
      "        L = mid",
      "        break",
      "    elif a[mid] < x:",
      "        lo = mid + 1",
      "    else:",
      "        hi = mid - 1",
    ]
    : ["lo, hi = 0, n", "while lo < hi:", "    mid = (lo + hi) // 2", `    if a[mid] ${c1} x:`, "        lo = mid + 1", "    else:", "        hi = mid", "L = lo"];
  const U = mut === "hiIsLast" ? "U - 1" : "U";
  const cnt = mut === "plusOne" ? "U - L + 1" : mut === "hiIsLast" ? "U - 1 - L" : "U - L";
  return [
    `a = [${a.join(", ")}]`,
    `n, x = ${a.length}, ${x}`,
    ...first,
    "lo, hi = 0, n",
    "while lo < hi:",
    "    mid = (lo + hi) // 2",
    `    if a[mid] ${c2} x:`,
    "        lo = mid + 1",
    "    else:",
    "        hi = mid",
    "U = lo",
    ...(mut === "absentNeg" ? ["if L == n or a[L] != x:", "    L = U = -1"] : []),
    `print(f"lower={L} upper={${U}} count={${cnt}}")`,
  ].join("\n");
}

function program(lang: Lang, a: number[], x: number, mut: Mut): string {
  return lang === "python" ? python(a, x, mut) : cLike(lang, a, x, mut);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-lower-upper-bound",
  version: "1",
  nodeIds: ["algo.search.bounds"],
  type: "output",
  subconcepts: ["lower-bound", "upper-bound", "count-via-bounds"],
  languages: LANGS,
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 2024);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const n = { easy: 7, medium: 8, hard: 9, exam_plus: 10 }[difficulty];
    const a: number[] = [];
    let v = r.int(1, 5);
    while (a.length < n) {
      const reps = r.int(1, 3);
      for (let i = 0; i < reps && a.length < n; i++) a.push(v);
      v += r.int(2, 4); // gaps of ≥ 2 leave room for absent values
    }
    const present = difficulty !== "exam_plus" || r.chance(0.4);
    let x: number;
    if (present) {
      const dupVals = [...new Set(a)].filter((y) => a.filter((z) => z === y).length >= (difficulty === "easy" ? 1 : 2));
      if (dupVals.length === 0) return null;
      x = dupVals[r.int(0, dupVals.length - 1)];
    } else {
      const k = r.int(1, n - 1);
      x = a[k] - 1;
      if (a.includes(x)) return null;
    }
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, a, x, null);
      lineTags[l] = tagLines(code[l]!, [["a[mid] < x", "lower-bound"], ["a[mid] <= x", "upper-bound"], ["count", "count-via-bounds"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, a, x, mm)]));
    return {
      params: { a, x },
      stem: `a = [${a.join(", ")}] (sorted), x = ${x}. The program computes the lower bound (first index with a[i] ≥ x), the upper bound (first index with a[i] > x) and their difference. What is printed?`,
      difficulty,
      watchedVars: ["lo", "hi", "mid"],
      code,
      lineTags,
      mutations: [
        { tag: "bound-lower-upper-swapped", whyWrong: "This output swaps the two tests: a[mid] < x finds the LOWER bound (first ≥ x); a[mid] <= x finds the UPPER bound (first > x).", code: mut("swapped") },
        { tag: "count-bounds-plus-one", whyWrong: "This output adds 1 to the count. Both bounds are half-open ends, so the number of copies is upper − lower exactly.", code: mut("plusOne") },
        { tag: "upper-bound-is-last", whyWrong: "This output reports the index of the last copy as the upper bound. Upper bound is one past the last copy: the first index with a[i] > x.", code: mut("hiIsLast") },
        { tag: "first-occ-stops-early", whyWrong: "This output uses a plain binary search for the lower end, which stops at whichever copy it hits first (or −1 if absent) instead of the first copy.", code: mut("anyMatch") },
        { tag: "bound-absent-minus-one", whyWrong: "This output reports −1 when x is absent. Both bounds return the insertion point (where x would go), so they are equal and the count is 0.", code: mut("absentNeg") },
      ],
      explain: (answer) => `Lower bound moves right while a[mid] < x; upper bound moves right while a[mid] ≤ x. Both are positions in 0…n, and upper − lower counts the copies of x (0 if absent). Output: ${answer}`,
    };
  },
};
