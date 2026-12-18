/**
 * Output questions on the two classic two-pointer patterns.
 *  1. Opposite ends on a sorted array of distinct values: count pairs (l < r) with a[l] + a[r] == T, moving
 *     both pointers after a hit, l on a small sum, r on a large one. The pairs are listed, then the count.
 *  2. Slow/fast dedup of a sorted array with repeats: k = 1; for each i, if b[i] != b[k − 1] write b[k++] = b[i].
 *     k is printed, then the whole array (the tail beyond k keeps its old values).
 * Wrong options are executed mutations: stop after the first pair, let the pointers meet (l <= r), write without
 * advancing k, advance k before writing, tail assumed cleared.
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "stopFirst" | "meet" | "noAdvance" | "advanceFirst" | "tailCleared";

function cLike(lang: Lang, a: number[], T: number, b: number[], mut: Mut): string {
  const ind = lang === "java" ? "        " : "    ";
  const say = (fmt: "pair" | "num") => lang === "c"
    ? (fmt === "pair" ? 'printf("(%d,%d) ", a[l], a[r]);' : "")
    : lang === "cpp" ? (fmt === "pair" ? 'std::cout << "(" << a[l] << "," << a[r] << ") ";' : "")
      : (fmt === "pair" ? 'System.out.print("(" + a[l] + "," + a[r] + ") ");' : "");
  const write = mut === "noAdvance" ? "b[k] = b[i];" : mut === "advanceFirst" ? "k++; b[k] = b[i];" : "b[k++] = b[i];";
  const tailN = mut === "tailCleared" ? "k" : "m";
  const lines = [
    lang === "java" ? `int[] a = {${a.join(", ")}};` : `int a[] = {${a.join(", ")}};`,
    `int l = 0, r = ${a.length - 1}, cnt = 0;`,
    `while (l ${mut === "meet" ? "<=" : "<"} r) {`,
    `    int s = a[l] + a[r];`,
    `    if (s == ${T}) { ${say("pair")} cnt++; ${mut === "stopFirst" ? "break; " : ""}l++; r--; }`,
    `    else if (s < ${T}) l++;`,
    "    else r--;",
    "}",
    lang === "c" ? 'printf("count=%d\\n", cnt);' : lang === "cpp" ? 'std::cout << "count=" << cnt << std::endl;' : 'System.out.println("count=" + cnt);',
    lang === "java" ? `int[] b = {${b.join(", ")}};` : `int b[] = {${b.join(", ")}};`,
    `int m = ${b.length}, k = 1;`,
    `for (int i = 1; i < m; i++) if (b[i] != b[k - 1]) { ${write} }`,
    ...(mut === "advanceFirst" ? ["k++;"] : []),
    lang === "c" ? `printf("k=%d:", k); for (int i = 0; i < ${tailN}; i++) printf(" %d", b[i]); printf("\\n");`
      : lang === "cpp" ? `std::cout << "k=" << k << ":"; for (int i = 0; i < ${tailN}; i++) std::cout << " " << b[i]; std::cout << std::endl;`
        : `StringBuilder s2 = new StringBuilder("k=" + k + ":"); for (int i = 0; i < ${tailN}; i++) s2.append(" ").append(b[i]); System.out.println(s2);`,
  ];
  const body = lines.map((x) => ind + x).join("\n");
  return lang === "c" ? C_MAIN(body) : lang === "cpp" ? CPP_MAIN(body) : JAVA_MAIN(body);
}

function python(a: number[], T: number, b: number[], mut: Mut): string {
  const write = mut === "noAdvance" ? ["        b[k] = b[i]"] : mut === "advanceFirst" ? ["        k += 1", "        b[k] = b[i]"] : ["        b[k] = b[i]", "        k += 1"];
  return [
    `a = [${a.join(", ")}]`,
    "l, r, cnt, found = 0, len(a) - 1, 0, []",
    `while l ${mut === "meet" ? "<=" : "<"} r:`,
    "    s = a[l] + a[r]",
    `    if s == ${T}:`,
    '        found.append(f"({a[l]},{a[r]})")',
    "        cnt += 1",
    ...(mut === "stopFirst" ? ["        break"] : []),
    "        l, r = l + 1, r - 1",
    `    elif s < ${T}:`,
    "        l += 1",
    "    else:",
    "        r -= 1",
    'print(" ".join(found) + (" " if found else "") + f"count={cnt}")',
    `b = [${b.join(", ")}]`,
    "k = 1",
    "for i in range(1, len(b)):",
    "    if b[i] != b[k - 1]:",
    ...write,
    ...(mut === "advanceFirst" ? ["k += 1"] : []),
    `print(f"k={k}:", *b[:${mut === "tailCleared" ? "k" : "len(b)"}])`,
  ].join("\n");
}

function program(lang: Lang, a: number[], T: number, b: number[], mut: Mut): string {
  return lang === "python" ? python(a, T, b, mut) : cLike(lang, a, T, b, mut);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-pairs-dedup",
  version: "1",
  nodeIds: ["ds.array.two-pointers"],
  type: "output",
  subconcepts: ["two-pointer-opposite-ends", "pair-sum-sorted", "two-pointer-same-direction", "remove-duplicates-inplace"],
  languages: LANGS,
  seeds: 100,
  generate(seed) {
    const r = prng(seed + 1928);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const n = { easy: 6, medium: 7, hard: 8, exam_plus: 8 }[difficulty];
    const a = r.shuffle(Array.from({ length: 20 }, (_, i) => i + 1)).slice(0, n).sort((x, y) => x - y);
    // pick a target with at least two pairs; hard levels also allow a "middle" element equal to T/2
    const counts = new Map<number, number>();
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) counts.set(a[i] + a[j], (counts.get(a[i] + a[j]) ?? 0) + 1);
    const good = [...counts].filter(([, c]) => c >= 2).map(([t]) => t);
    if (good.length === 0) return null;
    const T = good[r.int(0, good.length - 1)];
    const m = { easy: 6, medium: 7, hard: 8, exam_plus: 9 }[difficulty];
    const b: number[] = [];
    let v = r.int(1, 3);
    while (b.length < m) { const rep = r.int(1, 3); for (let i = 0; i < rep && b.length < m; i++) b.push(v); v += r.int(1, 3); }
    if (new Set(b).size === b.length) return null;
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, a, T, b, null);
      lineTags[l] = tagLines(code[l]!, [["while (l < r)", "two-pointer-opposite-ends"], ["while l < r", "two-pointer-opposite-ends"], [`== ${T}`, "pair-sum-sorted"], ["b[k - 1]", "remove-duplicates-inplace"], ["k++", "two-pointer-same-direction"], ["k += 1", "two-pointer-same-direction"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, a, T, b, mm)]));
    return {
      params: { a, T, b },
      stem: `Part 1: a = [${a.join(", ")}] (sorted, distinct), target ${T} — pairs are found with pointers from both ends. Part 2: b = [${b.join(", ")}] is de-duplicated in place with a slow pointer k; then k and the whole of b are printed. What is printed?`,
      difficulty,
      watchedVars: ["l", "r", "k"],
      code,
      lineTags,
      mutations: [
        { tag: "pair-sum-stop-early", whyWrong: "This output stops after the first pair. After a hit both pointers move inward and the search continues.", code: mut("stopFirst") },
        { tag: "two-pointer-cross", whyWrong: "This output lets the pointers meet (l <= r), so an element can pair with itself. Pairs need two different positions, l < r.", code: mut("meet") },
        { tag: "dedup-pointer-wrong", whyWrong: "This output writes each new value at b[k] but never advances k, so every new value overwrites the same slot.", code: mut("noAdvance") },
        { tag: "dedup-pointer-wrong", whyWrong: "This output advances k before writing, leaving a gap at the old b[k]. Write first, then advance (b[k++] = b[i]).", code: mut("advanceFirst") },
        { tag: "dedup-tail-cleared", whyWrong: "This output shows only the first k values. In-place de-duplication does not shrink the array; positions k … m−1 still hold their old values.", code: mut("tailCleared") },
      ],
      explain: (answer) => `Pairs: on a hit record it and move both pointers; if the sum is too small move l right, if too large move r left; stop when they meet. Dedup: b[0 … k−1] holds the distinct values in order; the rest of b is unchanged. Output:\n${answer}`,
    };
  },
};
