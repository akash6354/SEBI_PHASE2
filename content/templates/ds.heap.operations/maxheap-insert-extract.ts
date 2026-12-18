/**
 * Output questions on an array max-heap: distinct keys are inserted with sift-up, then the maximum is extracted
 * one or more times (last element to the root, sift-down to the LARGER child). The removed keys and the final
 * array are printed. Wrong options are executed mutations: sift stops after one swap, min-heap comparisons,
 * sift-down takes the first larger child instead of the larger one, extract shifts the array, array sorted.
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "single" | "minmax" | "firstChild" | "shift" | "sorted";

function cLike(lang: Lang, keys: number[], E: number, mut: Mut): string {
  const ind = lang === "java" ? "        " : "    ";
  const up = mut === "minmax" ? ">" : "<";
  const dn = mut === "minmax" ? "<" : ">";
  const loop = lang === "c" ? "while (1)" : "while (true)";
  const brk = mut === "single" ? ["        break;"] : [];
  const pick = mut === "firstChild"
    ? ["        if (l < n && h[l] " + dn + " h[i]) b = l;", "        else if (r < n && h[r] " + dn + " h[i]) b = r;"]
    : ["        if (l < n && h[l] " + dn + " h[b]) b = l;", "        if (r < n && h[r] " + dn + " h[b]) b = r;"];
  const removed = lang === "c" ? 'printf("removed %d\\n", top);' : lang === "cpp" ? 'std::cout << "removed " << top << "\\n";' : 'System.out.println("removed " + top);';
  const extract = mut === "shift"
    ? ["    for (int k = 0; k < n - 1; k++) h[k] = h[k + 1];", "    n--;"]
    : [
      "    n--;",
      "    h[0] = h[n];",
      "    int i = 0;",
      `    ${loop} {`,
      "        int l = 2 * i + 1, r = 2 * i + 2, b = i;",
      ...pick,
      "        if (b == i) break;",
      "        t = h[i]; h[i] = h[b]; h[b] = t;",
      "        i = b;",
      ...brk,
      "    }",
    ];
  const sortLines = mut === "sorted"
    ? ["for (int x = 1; x < n; x++) {", "    int v = h[x], y = x - 1;", "    while (y >= 0 && h[y] < v) { h[y + 1] = h[y]; y--; }", "    h[y + 1] = v;", "}"]
    : [];
  const printArr = lang === "c"
    ? ["for (int k = 0; k < n; k++) printf(k ? \" %d\" : \"%d\", h[k]);", "printf(\"\\n\");"]
    : lang === "cpp"
      ? ["for (int k = 0; k < n; k++) std::cout << (k ? \" \" : \"\") << h[k];", "std::cout << std::endl;"]
      : ["StringBuilder sb = new StringBuilder();", "for (int k = 0; k < n; k++) sb.append(k > 0 ? \" \" : \"\").append(h[k]);", "System.out.println(sb);"];
  const body = [
    lang === "java" ? "int[] h = new int[16];" : "int h[16] = {0};",
    lang === "java" ? `int[] keys = {${keys.join(", ")}};` : `int keys[] = {${keys.join(", ")}};`,
    "int n = 0, t = 0;",
    `for (int q = 0; q < ${keys.length}; q++) {`,
    "    int i = n++;",
    "    h[i] = keys[q];",
    `    while (i > 0 && h[(i - 1) / 2] ${up} h[i]) {`,
    "        t = h[i]; h[i] = h[(i - 1) / 2]; h[(i - 1) / 2] = t;",
    "        i = (i - 1) / 2;",
    ...brk,
    "    }",
    "}",
    `for (int e = 0; e < ${E}; e++) {`,
    "    int top = h[0];",
    ...extract,
    "    " + removed,
    "}",
    ...sortLines,
    ...printArr,
  ].map((x) => ind + x).join("\n");
  return lang === "c" ? C_MAIN(body) : lang === "cpp" ? CPP_MAIN(body) : JAVA_MAIN(body);
}

function python(keys: number[], E: number, mut: Mut): string {
  const up = mut === "minmax" ? ">" : "<";
  const dn = mut === "minmax" ? "<" : ">";
  const brk = (pad: string) => (mut === "single" ? [pad + "break"] : []);
  const pick = mut === "firstChild"
    ? [`        if l < n and h[l] ${dn} h[i]:`, "            b = l", `        elif r < n and h[r] ${dn} h[i]:`, "            b = r"]
    : [`        if l < n and h[l] ${dn} h[b]:`, "            b = l", `        if r < n and h[r] ${dn} h[b]:`, "            b = r"];
  const extract = mut === "shift"
    ? ["    h.pop(0)"]
    : [
      "    h[0] = h[-1]",
      "    h.pop()",
      "    i, n = 0, len(h)",
      "    while True:",
      "        l, r, b = 2 * i + 1, 2 * i + 2, i",
      ...pick,
      "        if b == i:",
      "            break",
      "        h[i], h[b] = h[b], h[i]",
      "        i = b",
      ...brk("        "),
    ];
  return [
    "h = []",
    `for x in [${keys.join(", ")}]:`,
    "    h.append(x)",
    "    i = len(h) - 1",
    `    while i > 0 and h[(i - 1) // 2] ${up} h[i]:`,
    "        h[i], h[(i - 1) // 2] = h[(i - 1) // 2], h[i]",
    "        i = (i - 1) // 2",
    ...brk("        "),
    `for _ in range(${E}):`,
    "    top = h[0]",
    ...extract,
    "    print(\"removed\", top)",
    ...(mut === "sorted" ? ["h.sort(reverse=True)"] : []),
    "print(*h)",
  ].join("\n");
}

function program(lang: Lang, keys: number[], E: number, mut: Mut): string {
  return lang === "python" ? python(keys, E, mut) : cLike(lang, keys, E, mut);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

const WHY: Record<Exclude<Mut, null>, [string, string]> = {
  single: ["sift-single-step", "This output stops each sift after one swap. Sift-up and sift-down keep swapping until the parent–child order holds (or the root/a leaf is reached)."],
  minmax: ["heap-min-max-swapped", "This output uses min-heap comparisons, so the smallest key rises to the root. In a max-heap every parent is at least as large as its children."],
  firstChild: ["sift-down-wrong-child", "This output swaps with the first child that is larger than the node. Sift-down must swap with the LARGER of the two children, or that child ends up above a bigger sibling."],
  shift: ["heap-extract-fill-wrong", "This output removes the root by shifting the whole array left. Extract moves the LAST element to the root and sifts it down."],
  sorted: ["heap-is-sorted", "This is the remaining keys in sorted order. A heap array is only ordered along each parent–child link, not sorted."],
};

export const template: Template = {
  id: "tpl-maxheap-insert-extract",
  version: "1",
  nodeIds: ["ds.heap.operations"],
  type: "output",
  subconcepts: ["sift-up", "sift-down", "heap-insert", "heap-extract", "sift-down-larger-child"],
  languages: LANGS,
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 1618);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const n = { easy: 6, medium: 7, hard: 8, exam_plus: 9 }[difficulty];
    const E = { easy: 1, medium: 1, hard: 2, exam_plus: 2 }[difficulty];
    const keys = r.shuffle(Array.from({ length: 40 }, (_, i) => i + 1)).slice(0, n);
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, keys, E, null);
      lineTags[l] = tagLines(code[l]!, [["h[(i - 1) / 2] <", "sift-up"], ["h[(i - 1) // 2] <", "sift-up"], ["h[0] = h[", "heap-extract"], ["h[r] > h[b]", "sift-down-larger-child"], ["h[l] > h[b]", "sift-down"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, keys, E, mm)]));
    return {
      params: { keys, E },
      stem: `Keys ${keys.join(", ")} are inserted in that order into an empty array max-heap (sift-up). Then the maximum is extracted ${E === 1 ? "once" : "twice"} (last element to the root, sift-down). What is printed?`,
      difficulty,
      watchedVars: ["h", "i", "n"],
      code,
      lineTags,
      mutations: (["single", "minmax", "firstChild", "shift", "sorted"] as const).map((m) => ({ tag: WHY[m][0], whyWrong: WHY[m][1], code: mut(m) })),
      explain: (answer) => "Insert: append, then swap with the parent while the parent is smaller. Extract: remove h[0], move the last element to the root, then swap it with its larger child while that child is bigger. Output:\n" + answer,
    };
  },
};
