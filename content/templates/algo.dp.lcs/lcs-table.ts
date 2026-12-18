/**
 * Output questions on the LCS table: L[i][j] = L[i−1][j−1] + 1 when x[i−1] == y[j−1], otherwise
 * max(L[i−1][j], L[i][j−1]). The program prints the LCS length and the last row of the table. Wrong options are
 * executed mutations: longest common SUBSTRING (reset to 0 on a mismatch, track the maximum), min instead of max
 * on a mismatch, a match adding 1 to the cell above instead of the diagonal.
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "substring" | "mismatchMin" | "matchUp";

function cLike(lang: Lang, x: string, y: string, mut: Mut): string {
  const n = x.length, m = y.length;
  const ind = lang === "java" ? "        " : "    ";
  const at = (s: string, i: string) => (lang === "java" ? `${s}.charAt(${i})` : `${s}[${i}]`);
  const match = mut === "matchUp" ? "L[i - 1][j] + 1" : "L[i - 1][j - 1] + 1";
  const mis = mut === "substring" ? "0" : mut === "mismatchMin" ? "(L[i - 1][j] < L[i][j - 1] ? L[i - 1][j] : L[i][j - 1])" : "(L[i - 1][j] > L[i][j - 1] ? L[i - 1][j] : L[i][j - 1])";
  const best = mut === "substring" ? "best" : `L[${n}][${m}]`;
  const pr = lang === "c"
    ? `printf("len=%d row=", ${best}); for (int j = 0; j <= ${m}; j++) printf(j ? ",%d" : "%d", L[${n}][j]); printf("\\n");`
    : lang === "cpp"
      ? `std::cout << "len=" << ${best} << " row="; for (int j = 0; j <= ${m}; j++) std::cout << (j ? "," : "") << L[${n}][j]; std::cout << std::endl;`
      : `StringBuilder s = new StringBuilder("len=" + ${best} + " row="); for (int j = 0; j <= ${m}; j++) s.append(j > 0 ? "," : "").append(L[${n}][j]); System.out.println(s);`;
  const lines = [
    lang === "java" ? `String x = "${x}", y = "${y}";` : `const char *x = "${x}", *y = "${y}";`,
    lang === "java" ? `int[][] L = new int[${n + 1}][${m + 1}];` : `int L[${n + 1}][${m + 1}] = {{0}};`,
    "int best = 0;",
    `for (int i = 1; i <= ${n}; i++) for (int j = 1; j <= ${m}; j++) {`,
    `    L[i][j] = (${at("x", "i - 1")} == ${at("y", "j - 1")}) ? ${match} : ${mis};`,
    "    if (L[i][j] > best) best = L[i][j];",
    "}",
    pr,
  ];
  const body = lines.map((l) => ind + l).join("\n");
  return lang === "c" ? C_MAIN(body) : lang === "cpp" ? CPP_MAIN(body) : JAVA_MAIN(body);
}

function python(x: string, y: string, mut: Mut): string {
  const n = x.length, m = y.length;
  const match = mut === "matchUp" ? "L[i - 1][j] + 1" : "L[i - 1][j - 1] + 1";
  const mis = mut === "substring" ? "0" : mut === "mismatchMin" ? "min(L[i - 1][j], L[i][j - 1])" : "max(L[i - 1][j], L[i][j - 1])";
  return [
    `x, y = "${x}", "${y}"`,
    `L = [[0] * ${m + 1} for _ in range(${n + 1})]`,
    "best = 0",
    `for i in range(1, ${n + 1}):`,
    `    for j in range(1, ${m + 1}):`,
    `        L[i][j] = ${match} if x[i - 1] == y[j - 1] else ${mis}`,
    "        best = max(best, L[i][j])",
    `print(f"len={${mut === "substring" ? "best" : `L[${n}][${m}]`}} row=" + ",".join(map(str, L[${n}])))`,
  ].join("\n");
}

function program(lang: Lang, x: string, y: string, mut: Mut): string {
  return lang === "python" ? python(x, y, mut) : cLike(lang, x, y, mut);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-lcs-table",
  version: "1",
  nodeIds: ["algo.dp.lcs"],
  type: "output",
  subconcepts: ["lcs-recurrence", "lcs-table-fill", "subsequence-vs-substring"],
  languages: LANGS,
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 7171);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const [n, m] = { easy: [4, 4], medium: [5, 5], hard: [6, 5], exam_plus: [7, 6] }[difficulty] as [number, number];
    const alpha = "ABCD";
    const x = Array.from({ length: n }, () => alpha[r.int(0, 3)]).join("");
    const y = Array.from({ length: m }, () => alpha[r.int(0, 3)]).join("");
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, x, y, null);
      lineTags[l] = tagLines(code[l]!, [["L[i - 1][j - 1] + 1", "lcs-recurrence"], ["max", "lcs-table-fill"], ["L[i - 1][j] > L[i][j - 1]", "lcs-table-fill"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, x, y, mm)]));
    return {
      params: { x, y },
      stem: `The LCS table L is filled for x = "${x}" and y = "${y}" (L[i][j] for prefixes of length i and j). The program prints the length of the longest common subsequence and the last row L[${n}][0..${m}]. What is printed?`,
      difficulty,
      watchedVars: ["L"],
      code,
      lineTags,
      mutations: [
        { tag: "lcs-substring-confused", whyWrong: "This output computes the longest common SUBSTRING (contiguous), resetting to 0 on every mismatch. A subsequence may skip characters, so a mismatch keeps the better of the two neighbours.", code: mut("substring") },
        { tag: "lcs-mismatch-wrong", whyWrong: "This output takes the smaller neighbour on a mismatch. LCS takes max(L[i−1][j], L[i][j−1]) — the better of dropping one character from either string.", code: mut("mismatchMin") },
        { tag: "lcs-match-wrong-cell", whyWrong: "This output adds 1 to the cell above on a match. A match extends the LCS of both shorter prefixes: L[i−1][j−1] + 1 (the diagonal).", code: mut("matchUp") },
      ],
      explain: (answer) => "Match: diagonal + 1. Mismatch: max of the cell above and the cell to the left. Row 0 and column 0 are 0. Output: " + answer,
    };
  },
};
