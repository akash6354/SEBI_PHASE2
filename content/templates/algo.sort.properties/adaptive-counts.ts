/**
 * Output questions on adaptivity, measured by counting comparisons: insertion sort stops shifting as soon as
 * the element is in place, so it makes n − 1 comparisons on sorted input and n(n − 1)/2 on reversed input;
 * selection sort scans the whole unsorted part every pass, n(n − 1)/2 comparisons whatever the input. The
 * program sorts a sorted, a reversed and a shuffled copy with both and prints the six counts. Wrong options are
 * executed mutations: insertion sort without its early stop, selection sort with an early stop when the pass
 * finds nothing smaller, and comparisons counted one extra per pass.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "insNoStop" | "selEarlyStop" | "extraPerPass";
type P = { shuffled: number[] };

function program(lang: Lang, p: P, m: Mut): string {
  const n = p.shuffled.length;
  const extra = m === "extraPerPass" ? 1 : 0;
  if (lang === "python") {
    return [
      "def ins(a):",
      "    a, c = list(a), 0",
      "    for i in range(1, len(a)):",
      "        j = i",
      ...(extra ? ["        c += 1"] : []),
      "        while j > 0:",
      "            c += 1",
      "            if a[j - 1] > a[j]:",
      "                a[j - 1], a[j] = a[j], a[j - 1]",
      "                j -= 1",
      "            else:",
      `                ${m === "insNoStop" ? "j -= 1" : "break"}`,
      "    return c",
      "def sel(a):",
      "    a, c = list(a), 0",
      "    for i in range(len(a) - 1):",
      "        k = i",
      "        for j in range(i + 1, len(a)):",
      "            c += 1",
      "            if a[j] < a[k]:",
      "                k = j",
      ...(m === "selEarlyStop" ? ["        if k == i:", "            break"] : []),
      "        a[i], a[k] = a[k], a[i]",
      "    return c",
      `s = list(range(1, ${n + 1}))`,
      `r = s[::-1]`,
      `x = [${p.shuffled.join(", ")}]`,
      "print(ins(s), ins(r), ins(x), sel(s), sel(r), sel(x))",
    ].join("\n");
  }
  const java = lang === "java";
  const A = java ? "int[] b" : "std::vector<int> a";
  const copy = java ? "int[] a = b.clone();" : "";
  const st = java ? "    static " : "";
  const ind = java ? "    " : "";
  const helper = [
    `${st}int ins(${A}) { ${copy} int c = 0; for (int i = 1; i < ${java ? "a.length" : "(int) a.size()"}; i++) { int j = i;${extra ? " c++;" : ""} while (j > 0) { c++; if (a[j - 1] > a[j]) { int t = a[j]; a[j] = a[j - 1]; a[j - 1] = t; j--; } else ${m === "insNoStop" ? "j--;" : "break;"} } } return c; }`,
    `${ind}${java ? "static " : ""}int sel(${A}) { ${copy} int c = 0; for (int i = 0; i + 1 < ${java ? "a.length" : "(int) a.size()"}; i++) { int k = i; for (int j = i + 1; j < ${java ? "a.length" : "(int) a.size()"}; j++) { c++; if (a[j] < a[k]) k = j; }${m === "selEarlyStop" ? " if (k == i) break;" : ""} int t = a[i]; a[i] = a[k]; a[k] = t; } return c; }`,
  ].join("\n");
  const decl = (name: string, xs: number[]) => (java ? `int[] ${name} = {${xs.join(", ")}};` : `std::vector<int> ${name} = {${xs.join(", ")}};`);
  const s = Array.from({ length: n }, (_, i) => i + 1);
  const lines = [
    decl("s", s), decl("r", [...s].reverse()), decl("x", p.shuffled),
    java ? 'System.out.println(ins(s) + " " + ins(r) + " " + ins(x) + " " + sel(s) + " " + sel(r) + " " + sel(x));' : 'std::cout << ins(s) << " " << ins(r) << " " << ins(x) << " " << sel(s) << " " << sel(r) << " " << sel(x) << std::endl;',
  ];
  return java ? javaProg(lines, helper) : cppProg(lines, helper, "#include <iostream>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-adaptive-counts",
  version: "1",
  nodeIds: ["algo.sort.properties"],
  type: "output",
  subconcepts: ["adaptive-sort", "sort-complexity-table"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 8963);
    const difficulty = difficultyOf(seed);
    const n = { easy: 4, medium: 5, hard: 6, exam_plus: 7 }[difficulty];
    const shuffled = r.shuffle(Array.from({ length: n }, (_, i) => i + 1));
    if (shuffled.every((v, i) => v === i + 1) || shuffled.every((v, i) => v === n - i)) return null;
    const p: P = { shuffled };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["break", "adaptive-sort"], ["def sel", "sort-complexity-table"], ["int sel(", "sort-complexity-table"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Insertion sort (shifting left until the element is in place) and selection sort (scan for the minimum, swap) each sort three arrays of size ${n}: already sorted, reversed, and [${shuffled.join(", ")}], counting element comparisons. The program prints the insertion counts then the selection counts. What is printed?`,
      difficulty,
      watchedVars: ["c"],
      code,
      lineTags,
      mutations: [
        { tag: "sort-adaptive-confused", whyWrong: "This output lets insertion sort keep comparing after the element is in place. It stops at the first smaller-or-equal neighbour, which is what makes it fast on sorted input.", code: mut("insNoStop") },
        { tag: "selection-adaptive-assumed", whyWrong: "This output lets selection sort stop when a pass finds nothing smaller. It cannot know the rest is sorted without scanning it, so every pass compares all remaining elements.", code: mut("selEarlyStop") },
        { tag: "sort-comparisons-miscounted", whyWrong: "This output adds one comparison per insertion pass on top of the real ones. Only the comparisons inside the loop are counted.", code: mut("extraPerPass") },
      ],
      explain: (answer) => `Insertion sort: ${n - 1} comparisons when sorted, ${(n * (n - 1)) / 2} when reversed. Selection sort: always ${(n * (n - 1)) / 2}. Output: ${answer}`,
    };
  },
};
