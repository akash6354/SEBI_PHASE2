/**
 * Output questions on recovering the cuts of an optimal rod: best[L] = max over i of price[i] + best[L − i], and
 * first[L] records the first piece i that reaches the maximum (strict >). Following first[] from n lists the
 * pieces. The program prints best[n] and the pieces. Wrong options are executed mutations: ties kept as the LAST
 * best piece (>=), the pieces listed by following best[] values instead of first[] (reading prices), and the
 * walk stopping after one piece.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "lastTie" | "onePiece" | "remainderUncut";
type P = { price: number[] };

function program(lang: Lang, p: P, m: Mut): string {
  const n = p.price.length - 1;
  const better = m === "lastTie" ? ">=" : ">";
  if (lang === "python") {
    return [
      `price = [${p.price.join(", ")}]`,
      "n = len(price) - 1",
      "best, first = [0] * (n + 1), [0] * (n + 1)",
      "for L in range(1, n + 1):",
      "    best[L] = -1",
      "    for i in range(1, L + 1):",
      `        if price[i] + best[L - i] ${better} best[L]:`,
      "            best[L], first[L] = price[i] + best[L - i], i",
      "pieces, L = [], n",
      "while L > 0:",
      "    pieces.append(first[L])",
      ...(m === "onePiece" ? ["    break"] : m === "remainderUncut" ? ["    if L - first[L] > 0:", "        pieces.append(L - first[L])", "    break"] : []),
      "    L -= first[L]",
      'print(best[n], "+".join(map(str, pieces)))',
    ].join("\n");
  }
  const java = lang === "java";
  const tail = m === "onePiece" ? " break;" : m === "remainderUncut" ? ` if (L - first[L] > 0) ${java ? "pieces.add" : "pieces.push_back"}(L - first[L]); break;` : "";
  const lines = [
    java ? `int[] price = {${p.price.join(", ")}};` : `std::vector<int> price = {${p.price.join(", ")}};`,
    `int n = ${n};`,
    java ? "int[] best = new int[n + 1], first = new int[n + 1];" : "std::vector<int> best(n + 1, 0), first(n + 1, 0);",
    `for (int L = 1; L <= n; L++) { best[L] = -1; for (int i = 1; i <= L; i++) if (price[i] + best[L - i] ${better} best[L]) { best[L] = price[i] + best[L - i]; first[L] = i; } }`,
    java ? "List<Integer> pieces = new ArrayList<>();" : "std::vector<int> pieces;",
    `for (int L = n; L > 0; L -= first[L]) { ${java ? "pieces.add" : "pieces.push_back"}(first[L]);${tail} }`,
    java ? "StringBuilder s = new StringBuilder();" : "std::string s;",
    `for (int q = 0; q < ${java ? "pieces.size()" : "(int) pieces.size()"}; q++) ${java ? 's.append(q > 0 ? "+" : "").append(pieces.get(q));' : 's += (q > 0 ? "+" : "") + std::to_string(pieces[q]);'}`,
    java ? 'System.out.println(best[n] + " " + s);' : 'std::cout << best[n] << " " << s << std::endl;',
  ];
  return java ? javaProg(lines, "", "import java.util.ArrayList;\nimport java.util.List;") : cppProg(lines, "", "#include <iostream>\n#include <string>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-rod-cuts",
  version: "1",
  nodeIds: ["algo.dp.rod-cutting"],
  type: "output",
  subconcepts: ["rod-table", "rod-recurrence"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 6197);
    const difficulty = difficultyOf(seed);
    const n = { easy: 4, medium: 5, hard: 6, exam_plus: 7 }[difficulty];
    const price = [0];
    for (let i = 1; i <= n; i++) price.push(price[i - 1] + r.int(1, 5));
    const p: P = { price };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["first[L]", "rod-table"], ["price[i] + best[L - i]", "rod-recurrence"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Rod of length ${n}, prices ${price.slice(1).map((x, i) => `${i + 1}:${x}`).join(", ")}. best[L] = max over a first piece i of price[i] + best[L − i]; first[L] remembers the first i that reaches the maximum. Following first[] from ${n} lists the pieces. The program prints best[${n}] and the pieces joined by "+". What is printed?`,
      difficulty,
      watchedVars: ["best", "first", "L"],
      code,
      lineTags,
      mutations: [
        { tag: "rod-ways-wrong", whyWrong: "This output keeps the LAST piece that reaches the maximum (>=). Different first pieces can tie; the table here records the first one (>), which changes the listed pieces.", code: mut("lastTie") },
        { tag: "rod-no-cut", whyWrong: "This output stops after the first piece. The remainder L − first[L] is itself cut optimally, so the walk continues with first[] of the remainder.", code: mut("onePiece") },
        { tag: "rod-one-cut", whyWrong: "This output lists the remainder as one uncut piece. The remainder is cut again according to first[], which may split it further.", code: mut("remainderUncut") },
      ],
      explain: (answer) => `Fill best[] bottom-up, then repeatedly take first[L] and continue with the rest of the rod. Output: ${answer}`,
    };
  },
};
