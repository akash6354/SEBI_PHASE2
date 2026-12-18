/**
 * Output questions on selection sort: pass i finds the minimum of a[i..n−1] and swaps it into a[i] (only when it
 * is not already there). Prints the array after pass K, then total comparisons and swaps. Wrong options are
 * executed mutations: swap on every smaller element found (exchange sort), maximum moved to the end instead,
 * minimum search starting at 0, array assumed fully sorted after K passes.
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "exchange" | "maxEnd" | "fromZero" | "fullSort";

function cLike(lang: Lang, a: number[], K: number, mut: Mut): string {
  const ind = lang === "java" ? "        " : "    ";
  const printArr = lang === "c"
    ? `for (int k = 0; k < n; k++) printf(k ? " %d" : "%d", a[k]); printf("\\n");`
    : lang === "cpp"
      ? "for (int k = 0; k < n; k++) std::cout << (k ? \" \" : \"\") << a[k]; std::cout << \"\\n\";"
      : "StringBuilder s = new StringBuilder(); for (int k = 0; k < n; k++) s.append(k > 0 ? \" \" : \"\").append(a[k]); System.out.println(s);";
  const fin = lang === "c" ? 'printf("comparisons=%d swaps=%d\\n", cmp, sw);'
    : lang === "cpp" ? 'std::cout << "comparisons=" << cmp << " swaps=" << sw << std::endl;'
      : 'System.out.println("comparisons=" + cmp + " swaps=" + sw);';
  const swap = (x: string, y: string) => `t = a[${x}]; a[${x}] = a[${y}]; a[${y}] = t; sw++;`;
  let inner: string[];
  if (mut === "exchange") inner = ["    for (int j = i + 1; j < n; j++) {", "        cmp++;", `        if (a[j] < a[i]) { ${swap("i", "j")} }`, "    }"];
  else if (mut === "maxEnd") inner = ["    int m = 0, e = n - 1 - i;", "    for (int j = 1; j <= e; j++) { cmp++; if (a[j] > a[m]) m = j; }", `    if (m != e) { ${swap("m", "e")} }`];
  else inner = [`    int m = i;`, `    for (int j = ${mut === "fromZero" ? "0" : "i + 1"}; j < n; j++) { cmp++; if (a[j] < a[m]) m = j; }`, `    if (m != i) { ${swap("m", "i")} }`];
  const body = [
    lang === "java" ? `int[] a = {${a.join(", ")}};` : `int a[] = {${a.join(", ")}};`,
    `int n = ${a.length}, cmp = 0, sw = 0, t = 0;`,
    "for (int i = 0; i < n - 1; i++) {",
    ...inner,
    mut === "fullSort" ? "" : `    if (i + 1 == ${K}) { ${printArr} }`,
    "}",
    mut === "fullSort" ? printArr : "",
    fin,
  ].filter((s) => s !== "").map((s) => ind + s).join("\n");
  return lang === "c" ? C_MAIN(body) : lang === "cpp" ? CPP_MAIN(body) : JAVA_MAIN(body);
}

function python(a: number[], K: number, mut: Mut): string {
  let inner: string[];
  if (mut === "exchange") inner = ["    for j in range(i + 1, n):", "        cmp += 1", "        if a[j] < a[i]:", "            a[i], a[j] = a[j], a[i]", "            sw += 1"];
  else if (mut === "maxEnd") inner = ["    m, e = 0, n - 1 - i", "    for j in range(1, e + 1):", "        cmp += 1", "        if a[j] > a[m]:", "            m = j", "    if m != e:", "        a[m], a[e] = a[e], a[m]", "        sw += 1"];
  else inner = ["    m = i", `    for j in range(${mut === "fromZero" ? "0" : "i + 1"}, n):`, "        cmp += 1", "        if a[j] < a[m]:", "            m = j", "    if m != i:", "        a[m], a[i] = a[i], a[m]", "        sw += 1"];
  return [
    `a = [${a.join(", ")}]`,
    "n = len(a)",
    "cmp = sw = 0",
    "for i in range(n - 1):",
    ...inner,
    ...(mut === "fullSort" ? [] : [`    if i + 1 == ${K}:`, "        print(*a)"]),
    ...(mut === "fullSort" ? ["print(*a)"] : []),
    'print(f"comparisons={cmp} swaps={sw}")',
  ].join("\n");
}

function program(lang: Lang, a: number[], K: number, mut: Mut): string {
  return lang === "python" ? python(a, K, mut) : cLike(lang, a, K, mut);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-selection-passes",
  version: "1",
  nodeIds: ["algo.sort.selection"],
  type: "output",
  subconcepts: ["selection-min-swap", "selection-pass-state", "selection-swap-count"],
  languages: LANGS,
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 1111);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const n = { easy: 5, medium: 6, hard: 7, exam_plus: 7 }[difficulty];
    const a = r.shuffle(Array.from({ length: 30 }, (_, i) => i + 1)).slice(0, n);
    const K = { easy: 1, medium: 2, hard: 2, exam_plus: 3 }[difficulty];
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, a, K, null);
      lineTags[l] = tagLines(code[l]!, [["a[j] < a[m]", "selection-min-swap"], ["m != i", "selection-swap-count"], [`i + 1 == ${K}`, "selection-pass-state"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, a, K, mm)]));
    return {
      params: { a, K },
      stem: `Selection sort on [${a.join(", ")}]: pass i swaps the minimum of a[i..n−1] into a[i] (no swap if it is already there). The array is printed after pass ${K}, then the totals. What is printed?`,
      difficulty,
      watchedVars: ["i", "m"],
      code,
      lineTags,
      mutations: [
        { tag: "selection-swap-misread", whyWrong: "This output swaps every time a smaller element is found. Selection sort only remembers the minimum's index and makes at most one swap per pass.", code: mut("exchange") },
        { tag: "selection-min-misplaced", whyWrong: "This output moves the MAXIMUM to the end of the unsorted part. This selection sort moves the minimum to the front.", code: mut("maxEnd") },
        { tag: "selection-min-misplaced", whyWrong: "This output searches for the minimum from index 0 every pass, re-scanning the sorted prefix. Pass i searches only a[i..n−1].", code: mut("fromZero") },
        { tag: "selection-pass-misread", whyWrong: `This shows the fully sorted array. After ${K} pass(es) only the first ${K} position(s) hold their final values; the rest is still unsorted.`, code: mut("fullSort") },
      ],
      explain: (answer) => "Pass i scans a[i+1..n−1] for the smallest value (n−1−i comparisons) and swaps it into position i if needed, so after k passes the first k positions are final. Comparisons are always n(n−1)/2. Output:\n" + answer,
    };
  },
};
