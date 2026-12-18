/**
 * Output questions on sort stability. Records (key, label) with repeated keys are sorted by key with insertion
 * sort or bubble sort (stable as written: strict comparisons) or swapping selection sort (unstable). The program
 * prints the records in their final order, so the order of equal keys shows whether the sort kept it.
 * Wrong options are other executed programs: a different algorithm, or the same one with a non-strict
 * comparison, each giving the order a learner with that belief about stability expects.
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Alg = "ins" | "sel" | "bub";
type V = { alg: Alg; strict: boolean };

function cLike(lang: Lang, keys: number[], labs: string[], v: V): string {
  const ind = lang === "java" ? "        " : "    ";
  const n = keys.length;
  const swap = (x: string, y: string) => `t = key[${x}]; key[${x}] = key[${y}]; key[${y}] = t; c = lab[${x}]; lab[${x}] = lab[${y}]; lab[${y}] = c;`;
  let loop: string[];
  if (v.alg === "ins") {
    loop = [
      `for (int i = 1; i < ${n}; i++) {`,
      "    int k = key[i]; char l = lab[i]; int j = i - 1;",
      `    while (j >= 0 && key[j] ${v.strict ? ">" : ">="} k) { key[j + 1] = key[j]; lab[j + 1] = lab[j]; j--; }`,
      "    key[j + 1] = k; lab[j + 1] = l;",
      "}",
    ];
  } else if (v.alg === "sel") {
    loop = [
      `for (int i = 0; i < ${n - 1}; i++) {`,
      "    int m = i;",
      `    for (int j = i + 1; j < ${n}; j++) if (key[j] ${v.strict ? "<" : "<="} key[m]) m = j;`,
      `    ${swap("i", "m")}`,
      "}",
    ];
  } else {
    loop = [
      `for (int p = 0; p < ${n - 1}; p++)`,
      `    for (int j = 0; j < ${n - 1} - p; j++)`,
      `        if (key[j] ${v.strict ? ">" : ">="} key[j + 1]) { ${swap("j", "j + 1")} }`,
    ];
  }
  const pr = lang === "c" ? `for (int i = 0; i < ${n}; i++) printf(i ? " %d%c" : "%d%c", key[i], lab[i]);\n${ind}printf("\\n");`
    : lang === "cpp" ? `for (int i = 0; i < ${n}; i++) std::cout << (i ? " " : "") << key[i] << lab[i];\n${ind}std::cout << std::endl;`
      : `StringBuilder s = new StringBuilder();\n${ind}for (int i = 0; i < ${n}; i++) s.append(i > 0 ? " " : "").append(key[i]).append(lab[i]);\n${ind}System.out.println(s);`;
  const body = [
    lang === "java" ? `int[] key = {${keys.join(", ")}};` : `int key[] = {${keys.join(", ")}};`,
    lang === "java" ? `char[] lab = {${labs.map((x) => `'${x}'`).join(", ")}};` : `char lab[] = {${labs.map((x) => `'${x}'`).join(", ")}};`,
    "int t = 0; char c = ' ';",
    ...loop,
    ...(lang === "java" ? [] : ["(void)t; (void)c;"]),
    pr,
  ].map((x) => ind + x).join("\n");
  return lang === "c" ? C_MAIN(body) : lang === "cpp" ? CPP_MAIN(body) : JAVA_MAIN(body);
}

function python(keys: number[], labs: string[], v: V): string {
  const n = keys.length;
  let loop: string[];
  if (v.alg === "ins") {
    loop = [`for i in range(1, ${n}):`, "    k, l, j = key[i], lab[i], i - 1", `    while j >= 0 and key[j] ${v.strict ? ">" : ">="} k:`, "        key[j + 1], lab[j + 1] = key[j], lab[j]", "        j -= 1", "    key[j + 1], lab[j + 1] = k, l"];
  } else if (v.alg === "sel") {
    loop = [`for i in range(${n - 1}):`, "    m = i", `    for j in range(i + 1, ${n}):`, `        if key[j] ${v.strict ? "<" : "<="} key[m]:`, "            m = j", "    key[i], key[m] = key[m], key[i]", "    lab[i], lab[m] = lab[m], lab[i]"];
  } else {
    loop = [`for p in range(${n - 1}):`, `    for j in range(${n - 1} - p):`, `        if key[j] ${v.strict ? ">" : ">="} key[j + 1]:`, "            key[j], key[j + 1] = key[j + 1], key[j]", "            lab[j], lab[j + 1] = lab[j + 1], lab[j]"];
  }
  return [`key = [${keys.join(", ")}]`, `lab = [${labs.map((x) => `"${x}"`).join(", ")}]`, ...loop, `print(*[f"{key[i]}{lab[i]}" for i in range(${n})])`].join("\n");
}

function program(lang: Lang, keys: number[], labs: string[], v: V): string {
  return lang === "python" ? python(keys, labs, v) : cLike(lang, keys, labs, v);
}

const NAME: Record<Alg, string> = { ins: "insertion sort", sel: "selection sort", bub: "bubble sort" };
const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-sort-stability",
  version: "1",
  nodeIds: ["algo.sort.properties"],
  type: "output",
  subconcepts: ["stable-sort"],
  languages: LANGS,
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 3690);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const n = { easy: 5, medium: 6, hard: 7, exam_plus: 8 }[difficulty];
    const kmax = { easy: 2, medium: 3, hard: 3, exam_plus: 4 }[difficulty];
    const keys = Array.from({ length: n }, () => r.int(1, kmax));
    if (new Set(keys).size === n) return null;
    const labs = "abcdefgh".slice(0, n).split("");
    const alg = (["ins", "sel", "bub"] as const)[r.int(0, 2)];
    const truth: V = { alg, strict: true };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, keys, labs, truth);
      lineTags[l] = tagLines(code[l]!, [["key[j] >", "stable-sort"], ["key[j] <", "stable-sort"]]);
    }
    const prog = (v: V) => Object.fromEntries(LANGS.map((l) => [l, program(l, keys, labs, v)]));
    const stable = alg !== "sel";
    const mutations = stable
      ? [
        { tag: "stable-vs-unstable-sort", whyWrong: `This is the order swapping selection sort gives. ${NAME[alg]} with a strict > comparison never moves an element past an equal one, so equal keys keep their original order (stable).`, code: prog({ alg: "sel", strict: true }) },
        { tag: "stable-vs-unstable-sort", whyWrong: `This output would need the comparison to be >= so that equal elements are moved past each other. As written (strict >), ${NAME[alg]} is stable.`, code: prog({ alg, strict: false }) },
        { tag: "stable-vs-unstable-sort", whyWrong: "This order reverses some equal keys, which a stable sort never does.", code: prog({ alg: alg === "ins" ? "bub" : "ins", strict: false }) },
      ]
      : [
        { tag: "stable-vs-unstable-sort", whyWrong: "This output keeps equal keys in their original order, as a stable sort would. Swapping selection sort can carry an element past an equal one when it swaps the minimum into place, so it is not stable.", code: prog({ alg: "ins", strict: true }) },
        { tag: "stable-vs-unstable-sort", whyWrong: "This output picks the LAST of several equal minima (<=). With a strict <, selection sort picks the first one it finds.", code: prog({ alg: "sel", strict: false }) },
        { tag: "stable-vs-unstable-sort", whyWrong: "This order is what a non-strict bubble sort produces; the program is a selection sort with strict <.", code: prog({ alg: "bub", strict: false }) },
      ];
    return {
      params: { keys, labs, alg },
      stem: `Records ${keys.map((k, i) => `${k}${labs[i]}`).join(", ")} (key then label) are sorted by key with ${NAME[alg]}${alg === "sel" ? " (swap the minimum into place)" : ""}, using a strict comparison. What order is printed?`,
      difficulty,
      watchedVars: ["key", "lab"],
      code,
      lineTags,
      mutations,
      explain: (answer) => `${stable ? `${NAME[alg]} with a strict comparison only moves an element past strictly larger ones, so equal keys stay in input order (stable).` : "Selection sort swaps the minimum into position i; the element it displaces can jump past an equal key, so equal keys may change order (unstable)."} Output: ${answer}`,
    };
  },
};
