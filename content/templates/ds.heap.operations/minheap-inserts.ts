/**
 * Output questions on building a MIN-heap by repeated insertion: each key is appended and sifted up while it is
 * smaller than its parent ((i − 1) / 2). The program prints the array after every insertion. Wrong options are
 * executed mutations: a single sift-up step only, the max-heap rule used instead, and the key compared with its
 * sibling (i − 1) instead of its parent.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "oneStep" | "maxRule" | "sibling";
type P = { keys: number[] };

function program(lang: Lang, p: P, m: Mut): string {
  const par = m === "sibling" ? "i - 1" : "(i - 1) / 2";
  const cmp = m === "maxRule" ? ">" : "<";
  if (lang === "python") {
    return [
      "h, out = [], []",
      `for k in [${p.keys.join(", ")}]:`,
      "    h.append(k)",
      "    i = len(h) - 1",
      `    while i > 0 and h[i] ${cmp} h[${par.replace("/", "//")}]:`,
      `        j = ${par.replace("/", "//")}`,
      "        h[i], h[j] = h[j], h[i]",
      `        i = j${m === "oneStep" ? "\n        break" : ""}`,
      '    out.append(",".join(map(str, h)))',
      'print(" ".join(out))',
    ].join("\n");
  }
  const java = lang === "java";
  const lines = [
    java ? `int[] keys = {${p.keys.join(", ")}};` : `std::vector<int> keys = {${p.keys.join(", ")}};`,
    java ? "List<Integer> h = new ArrayList<>();" : "std::vector<int> h;",
    java ? "StringBuilder out = new StringBuilder();" : "std::string out;",
    "for (int k : keys) {",
    `    h.${java ? "add" : "push_back"}(k);`,
    `    int i = ${java ? "h.size()" : "(int) h.size()"} - 1;`,
    `    while (i > 0 && ${java ? "h.get(i)" : "h[i]"} ${cmp} ${java ? `h.get(${par})` : `h[${par}]`}) { int j = ${par}; ${java ? "int t = h.get(i); h.set(i, h.get(j)); h.set(j, t);" : "std::swap(h[i], h[j]);"} i = j;${m === "oneStep" ? " break;" : ""} }`,
    `    ${java ? 'if (out.length() > 0) out.append(" ");' : 'if (!out.empty()) out += " ";'}`,
    `    for (int q = 0; q < ${java ? "h.size()" : "(int) h.size()"}; q++) ${java ? 'out.append(q > 0 ? "," : "").append(h.get(q));' : 'out += (q > 0 ? "," : "") + std::to_string(h[q]);'}`,
    "}",
    java ? "System.out.println(out);" : "std::cout << out << std::endl;",
  ];
  return java ? javaProg(lines, "", "import java.util.ArrayList;\nimport java.util.List;") : cppProg(lines, "", "#include <iostream>\n#include <string>\n#include <utility>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-minheap-inserts",
  version: "1",
  nodeIds: ["ds.heap.operations"],
  type: "trace",
  subconcepts: ["sift-up", "heap-insert"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 2803);
    const difficulty = difficultyOf(seed);
    const n = { easy: 4, medium: 5, hard: 6, exam_plus: 7 }[difficulty];
    const keys = r.shuffle(Array.from({ length: 40 }, (_, k) => k + 1)).slice(0, n);
    const p: P = { keys };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["(i - 1)", "sift-up"], ["append(k)", "heap-insert"], ["push_back(k)", "heap-insert"], ["h.add(k)", "heap-insert"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Keys ${keys.join(", ")} are inserted one by one into an array min-heap: append, then swap with the parent ((i − 1) / 2) while smaller. The program prints the array after each insertion. What is printed?`,
      difficulty,
      watchedVars: ["h", "i", "j"],
      code,
      lineTags,
      mutations: [
        { tag: "sift-single-step", whyWrong: "This trace moves a new key up at most one level. Sift-up keeps swapping until the parent is smaller or the key reaches the root.", code: mut("oneStep") },
        { tag: "heap-min-max-swapped", whyWrong: "This trace keeps the LARGEST key on top (the max-heap rule). In a min-heap every parent is smaller than its children.", code: mut("maxRule") },
        { tag: "heap-index-arithmetic", whyWrong: "This trace compares the new key with the element just before it (i − 1). Its parent is at (i − 1) / 2.", code: mut("sibling") },
      ],
      explain: (answer) => `Each new key starts at the end and climbs while it is smaller than its parent at (i − 1) / 2. Output: ${answer}`,
    };
  },
};
