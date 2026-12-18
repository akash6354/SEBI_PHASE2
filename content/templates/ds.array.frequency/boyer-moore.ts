/**
 * Output questions on Boyer–Moore majority voting: when count is 0 the current element becomes the candidate
 * with count 1; equal elements add one, others subtract one. A second pass counts the candidate's occurrences
 * and reports majority only if it appears more than n/2 times. Wrong options are executed mutations: the last
 * element taken as candidate, verification skipped, count reset to 0 instead of 1, candidate taken as the most
 * frequent value.
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "lastElem" | "noVerify" | "resetZero" | "mode";

function cLike(lang: Lang, a: number[], mut: Mut): string {
  const ind = lang === "java" ? "        " : "    ";
  const n = a.length;
  const vote = mut === "mode"
    ? [`for (int i = 0; i < ${n}; i++) { int c = 0; for (int j = 0; j < ${n}; j++) if (a[j] == a[i]) c++; if (c > cnt) { cnt = c; cand = a[i]; } }`]
    : [
      `for (int i = 0; i < ${n}; i++) {`,
      `    if (cnt == 0) { cand = a[i]; cnt = ${mut === "resetZero" ? 0 : 1}; }`,
      "    else if (a[i] == cand) cnt++;",
      "    else cnt--;",
      "}",
      ...(mut === "lastElem" ? [`cand = a[${n - 1}];`] : []),
    ];
  const verdict = mut === "noVerify" ? '"yes"' : `(occ > ${n} / 2 ? "yes" : "no")`;
  const lines = [
    lang === "java" ? `int[] a = {${a.join(", ")}};` : `int a[] = {${a.join(", ")}};`,
    "int cand = 0, cnt = 0, occ = 0;",
    ...vote,
    `for (int i = 0; i < ${n}; i++) if (a[i] == cand) occ++;`,
    lang === "c" ? `printf("candidate=%d votes=%d occurrences=%d majority=%s\\n", cand, cnt, occ, ${verdict});`
      : lang === "cpp" ? `std::cout << "candidate=" << cand << " votes=" << cnt << " occurrences=" << occ << " majority=" << ${verdict} << std::endl;`
        : `System.out.println("candidate=" + cand + " votes=" + cnt + " occurrences=" + occ + " majority=" + ${verdict});`,
  ];
  const body = lines.map((l) => ind + l).join("\n");
  return lang === "c" ? C_MAIN(body) : lang === "cpp" ? CPP_MAIN(body) : JAVA_MAIN(body);
}

function python(a: number[], mut: Mut): string {
  const vote = mut === "mode"
    ? ["cand = max(a, key=a.count)", "cnt = a.count(cand)"]
    : [
      "cand, cnt = 0, 0",
      "for x in a:",
      "    if cnt == 0:",
      `        cand, cnt = x, ${mut === "resetZero" ? 0 : 1}`,
      "    elif x == cand:",
      "        cnt += 1",
      "    else:",
      "        cnt -= 1",
      ...(mut === "lastElem" ? ["cand = a[-1]"] : []),
    ];
  return [
    `a = [${a.join(", ")}]`,
    ...vote,
    "occ = a.count(cand)",
    `print(f"candidate={cand} votes={cnt} occurrences={occ} majority={${mut === "noVerify" ? "'yes'" : "'yes' if occ > len(a) // 2 else 'no'"}}")`,
  ].join("\n");
}

function program(lang: Lang, a: number[], mut: Mut): string {
  return lang === "python" ? python(a, mut) : cLike(lang, a, mut);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-boyer-moore",
  version: "1",
  nodeIds: ["ds.array.frequency"],
  type: "output",
  subconcepts: ["majority-element", "count-array"],
  languages: LANGS,
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 6420);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const n = { easy: 7, medium: 8, hard: 9, exam_plus: 9 }[difficulty];
    const hasMajority = difficulty !== "exam_plus" && !(difficulty === "hard" && r.chance(0.5));
    let a: number[];
    if (hasMajority) {
      const m = r.int(1, 9);
      const k = Math.floor(n / 2) + 1;
      a = r.shuffle([...Array(k).fill(m), ...Array.from({ length: n - k }, () => { let v; do v = r.int(1, 9); while (v === m); return v; })]);
    } else {
      a = Array.from({ length: n }, () => r.int(1, 4));
      const freq = Math.max(...[1, 2, 3, 4].map((v) => a.filter((x) => x === v).length));
      if (freq > n / 2) return null;
    }
    // a learner's shortcuts must give visibly different results
    if (a[n - 1] === (() => { let c = 0, k = 0; for (const x of a) { if (k === 0) { c = x; k = 1; } else if (x === c) k++; else k--; } return c; })()) return null;
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, a, null);
      lineTags[l] = tagLines(code[l]!, [["cnt == 0", "majority-element"], ["occ", "count-array"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, a, mm)]));
    return {
      params: { a },
      stem: `Boyer–Moore majority voting on [${a.join(", ")}], then a second pass counts the candidate. The program prints the candidate, the final vote count, the occurrences, and whether it is a majority (more than n/2). What is printed?`,
      difficulty,
      watchedVars: ["cand", "cnt"],
      code,
      lineTags,
      mutations: [
        { tag: "majority-last-element", whyWrong: "This output takes the last element as the candidate. The candidate changes only when the count has dropped to 0.", code: mut("lastElem") },
        { tag: "majority-verify-skipped", whyWrong: "This output reports a majority without checking. The voting pass always ends with some candidate; only the second (counting) pass shows whether it really appears more than n/2 times.", code: mut("noVerify") },
        { tag: "bm-count-reset-wrong", whyWrong: "This output sets the count to 0 when a new candidate is taken. The new candidate has been seen once, so its count starts at 1.", code: mut("resetZero") },
        { tag: "bm-candidate-is-mode", whyWrong: "This output takes the most frequent value as the candidate. Boyer–Moore's candidate is only guaranteed to be the majority if one exists; without a majority it can be any value.", code: mut("mode") },
      ],
      explain: (answer) => "Pair off different values: each mismatch cancels one vote, and a new candidate starts at count 1. A true majority survives the cancelling, but the candidate must be verified with a counting pass. Output: " + answer,
    };
  },
};
