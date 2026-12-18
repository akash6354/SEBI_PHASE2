/**
 * Output questions on insertion sort: for i = 1 … n−1, key = a[i] is moved left past every larger element
 * (each move is one shift) and written into the gap. Prints the array after the first K insertions, then the
 * total number of shifts. Wrong options are executed mutations: the shift loop stops before index 0, the key is
 * never written back, the prefix assumed to hold the K+1 smallest values (that is selection sort), comparisons
 * counted instead of shifts.
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "stopEarly" | "noWrite" | "selection" | "countCmp";

function cLike(lang: Lang, a: number[], K: number, mut: Mut): string {
  const ind = lang === "java" ? "        " : "    ";
  const printArr = lang === "c"
    ? `for (int k = 0; k < n; k++) printf(k ? " %d" : "%d", a[k]); printf("\\n");`
    : lang === "cpp"
      ? "for (int k = 0; k < n; k++) std::cout << (k ? \" \" : \"\") << a[k]; std::cout << \"\\n\";"
      : "StringBuilder s = new StringBuilder(); for (int k = 0; k < n; k++) s.append(k > 0 ? \" \" : \"\").append(a[k]); System.out.println(s);";
  const fin = lang === "c" ? 'printf("shifts=%d\\n", sh);' : lang === "cpp" ? 'std::cout << "shifts=" << sh << std::endl;' : 'System.out.println("shifts=" + sh);';
  let loop: string[];
  if (mut === "selection") {
    loop = [
      "for (int i = 0; i < n - 1; i++) {",
      "    int m = i;",
      "    for (int j = i + 1; j < n; j++) { if (a[j] < a[m]) m = j; }",
      "    if (m != i) { int t = a[m]; a[m] = a[i]; a[i] = t; sh++; }",
      `    if (i + 1 == ${K + 1}) { ${printArr} }`,
      "}",
    ];
  } else {
    loop = [
      "for (int i = 1; i < n; i++) {",
      "    int key = a[i], j = i - 1;",
      mut === "countCmp"
        ? `    while (j >= 0) { sh++; if (a[j] <= key) break; a[j + 1] = a[j]; j--; }`
        : `    while (j ${mut === "stopEarly" ? ">" : ">="} 0 && a[j] > key) { a[j + 1] = a[j]; j--; sh++; }`,
      mut === "noWrite" ? (lang === "java" ? "    if (key < 0) a[0] = key;" : "    (void)key;") : "    a[j + 1] = key;",
      `    if (i == ${K}) { ${printArr} }`,
      "}",
    ];
  }
  const body = [lang === "java" ? `int[] a = {${a.join(", ")}};` : `int a[] = {${a.join(", ")}};`, `int n = ${a.length}, sh = 0;`, ...loop, fin].map((s) => ind + s).join("\n");
  return lang === "c" ? C_MAIN(body) : lang === "cpp" ? CPP_MAIN(body) : JAVA_MAIN(body);
}

function python(a: number[], K: number, mut: Mut): string {
  let loop: string[];
  if (mut === "selection") {
    loop = ["for i in range(n - 1):", "    m = i", "    for j in range(i + 1, n):", "        if a[j] < a[m]:", "            m = j", "    if m != i:", "        a[m], a[i] = a[i], a[m]", "        sh += 1", `    if i + 1 == ${K + 1}:`, "        print(*a)"];
  } else {
    loop = [
      "for i in range(1, n):",
      "    key, j = a[i], i - 1",
      ...(mut === "countCmp"
        ? ["    while j >= 0:", "        sh += 1", "        if a[j] <= key:", "            break", "        a[j + 1] = a[j]", "        j -= 1"]
        : [`    while j ${mut === "stopEarly" ? ">" : ">="} 0 and a[j] > key:`, "        a[j + 1] = a[j]", "        j -= 1", "        sh += 1"]),
      ...(mut === "noWrite" ? [] : ["    a[j + 1] = key"]),
      `    if i == ${K}:`,
      "        print(*a)",
    ];
  }
  return [`a = [${a.join(", ")}]`, "n = len(a)", "sh = 0", ...loop, 'print(f"shifts={sh}")'].join("\n");
}

function program(lang: Lang, a: number[], K: number, mut: Mut): string {
  return lang === "python" ? python(a, K, mut) : cLike(lang, a, K, mut);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-insertion-passes",
  version: "1",
  nodeIds: ["algo.sort.insertion"],
  type: "output",
  subconcepts: ["insertion-shift", "insertion-pass-state", "insertion-shift-count"],
  languages: LANGS,
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 2222);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const n = { easy: 5, medium: 6, hard: 7, exam_plus: 7 }[difficulty];
    const a = r.shuffle(Array.from({ length: 30 }, (_, i) => i + 1)).slice(0, n);
    const K = { easy: 2, medium: 3, hard: 3, exam_plus: 4 }[difficulty];
    // make sure some key among the first K insertions travels all the way to index 0
    if (!a.slice(1, K + 1).some((v, idx) => a.slice(0, idx + 1).every((u) => u > v))) return null;
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, a, K, null);
      lineTags[l] = tagLines(code[l]!, [["a[j + 1] = a[j]", "insertion-shift"], ["sh++", "insertion-shift-count"], ["sh += 1", "insertion-shift-count"], [`i == ${K}`, "insertion-pass-state"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, a, K, mm)]));
    return {
      params: { a, K },
      stem: `Insertion sort on [${a.join(", ")}]: each key a[i] is shifted left past larger elements and written into the gap. The array is printed after the first ${K} insertions (i = 1 … ${K}), then the total number of shifts. What is printed?`,
      difficulty,
      watchedVars: ["i", "j", "key"],
      code,
      lineTags,
      mutations: [
        { tag: "insertion-shift-wrong", whyWrong: "This output stops the shift loop at j > 0, so a key smaller than everything before it can never reach index 0.", code: mut("stopEarly") },
        { tag: "insertion-shift-wrong", whyWrong: "This output shifts the larger elements right but never writes the key into the gap, so the key is lost and a value is duplicated.", code: mut("noWrite") },
        { tag: "insertion-final-assumed", whyWrong: `This output assumes the first ${K + 1} positions already hold the ${K + 1} smallest values of the whole array (that is what selection sort gives). Insertion sort only sorts the prefix it has seen; later small values have not been inserted yet.`, code: mut("selection") },
        { tag: "insertion-shift-misread", whyWrong: "This output counts comparisons, including the one that stops each insertion. A shift happens only when an element actually moves right; total shifts = number of inversions.", code: mut("countCmp") },
      ],
      explain: (answer) => "Insertion i takes key = a[i], moves each larger element of the sorted prefix one place right (one shift each), and drops key into the gap; after K insertions the first K+1 positions are sorted among themselves. Total shifts = inversions. Output:\n" + answer,
    };
  },
};
