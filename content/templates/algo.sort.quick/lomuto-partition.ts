/**
 * Output questions on one Lomuto partition (pivot = last element): the array after partitioning and the
 * returned pivot index. Wrong options are executed mutations (strict < on duplicates, returning i instead of
 * i + 1, skipping the final pivot swap, sorting everything).
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "lt" | "retI" | "noSwap" | "sorted";

function program(lang: Lang, a: number[], mut: Mut): string {
  const n = a.length;
  const cmp = mut === "lt" ? "<" : "<=";
  const ret = mut === "retI" ? "i" : "i + 1";
  if (lang === "python") {
    const lines = [`a = [${a.join(", ")}]`, `n = ${n}`];
    if (mut === "sorted") lines.push("a.sort()", "p = a.index(" + String([...a].pop()) + ")");
    else {
      lines.push("pivot = a[n - 1]", "i = -1", "for j in range(n - 1):", `    if a[j] ${cmp} pivot:`, "        i += 1", "        a[i], a[j] = a[j], a[i]");
      if (mut !== "noSwap") lines.push("a[i + 1], a[n - 1] = a[n - 1], a[i + 1]");
      lines.push(`p = ${ret}`);
    }
    lines.push("print(*a)", "print('p =', p)");
    return lines.join("\n");
  }
  const ind = lang === "java" ? "        " : "    ";
  const body = [lang === "java" ? `${ind}int[] a = {${a.join(", ")}};` : `${ind}int a[] = {${a.join(", ")}};`, `${ind}int n = ${n}, p;`];
  if (mut === "sorted") {
    body.push(
      `${ind}int pv = a[n - 1];`,
      `${ind}for (int x = 1; x < n; x++) {`, `${ind}    int v = a[x], y = x - 1;`, `${ind}    while (y >= 0 && a[y] > v) { a[y + 1] = a[y]; y--; }`, `${ind}    a[y + 1] = v;`, `${ind}}`,
      `${ind}p = 0;`, `${ind}while (a[p] != pv) p++;`,
    );
  } else {
    body.push(
      `${ind}int pivot = a[n - 1], i = -1, t = 0;`,
      `${ind}for (int j = 0; j < n - 1; j++) {`,
      `${ind}    if (a[j] ${cmp} pivot) {`,
      `${ind}        i++;`,
      `${ind}        t = a[i]; a[i] = a[j]; a[j] = t;`,
      `${ind}    }`,
      `${ind}}`,
    );
    if (mut !== "noSwap") body.push(`${ind}t = a[i + 1]; a[i + 1] = a[n - 1]; a[n - 1] = t;`);
    body.push(`${ind}p = ${ret};`);
  }
  if (lang === "c") {
    body.push(`${ind}for (int k = 0; k < n; k++) printf(k ? " %d" : "%d", a[k]);`, `${ind}printf("\\np = %d\\n", p);`);
    return C_MAIN(body.join("\n"));
  }
  if (lang === "cpp") {
    body.push(`${ind}for (int k = 0; k < n; k++) std::cout << (k ? " " : "") << a[k];`, `${ind}std::cout << "\\np = " << p << std::endl;`);
    return CPP_MAIN(body.join("\n"));
  }
  body.push(`${ind}StringBuilder s = new StringBuilder();`, `${ind}for (int k = 0; k < n; k++) s.append(k > 0 ? " " : "").append(a[k]);`, `${ind}System.out.println(s);`, `${ind}System.out.println("p = " + p);`);
  return JAVA_MAIN(body.join("\n"));
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-lomuto-partition",
  version: "1",
  nodeIds: ["algo.sort.quick"],
  type: "output",
  subconcepts: ["lomuto-partition", "quick-array-after-partition", "partition-boundary"],
  languages: LANGS,
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 4242);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const n = { easy: 5, medium: 6, hard: 7, exam_plus: 8 }[difficulty];
    const a: number[] = [];
    for (let i = 0; i < n; i++) a.push(r.int(1, difficulty === "easy" ? 20 : 12));
    const pivot = a[n - 1];
    const smaller = a.slice(0, n - 1).filter((x) => x < pivot).length;
    if (smaller === 0 || smaller === n - 1) return null;
    if ((difficulty === "hard" || difficulty === "exam_plus") && !a.slice(0, n - 1).includes(pivot)) return null;
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, a, null);
      lineTags[l] = tagLines(code[l]!, [["<= pivot", "lomuto-partition"], ["a[i + 1]", "partition-boundary"], ["p = i + 1", "quick-array-after-partition"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, a, mm)]));
    return {
      params: { a },
      stem: `One Lomuto partition of [${a.join(", ")}] with the LAST element (${pivot}) as pivot. The array afterwards and the returned pivot index p are printed. What is printed?`,
      difficulty,
      watchedVars: ["i", "j", "a"],
      code,
      lineTags,
      mutations: [
        { tag: "partition-sorts-sides", whyWrong: "This is the fully sorted array. One partition only puts the pivot in its final place with smaller-or-equal elements to its left; each side stays unsorted.", code: mut("sorted") },
        { tag: "wrong-partition-boundary", whyWrong: "This returns i instead of i + 1. After the loop, i is the last index holding an element ≤ pivot; the pivot goes to i + 1.", code: mut("retI") },
        { tag: "wrong-partition-boundary", whyWrong: "This output skips the final swap, so the pivot never moves to its position i + 1.", code: mut("noSwap") },
        { tag: "partition-side-wrong", whyWrong: "This uses a strict < test, so elements EQUAL to the pivot stay on the right side.", code: mut("lt") },
      ],
      explain: (answer) => `Scan j = 0 … n − 2; whenever a[j] ≤ pivot, advance i and swap a[i], a[j]. Finally swap the pivot into a[i + 1] and return i + 1. Output:\n${answer}`,
    };
  },
};
