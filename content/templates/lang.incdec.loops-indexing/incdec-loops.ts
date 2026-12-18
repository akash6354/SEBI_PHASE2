/**
 * Output questions on ++/-- inside loop conditions and array indices (C, C++, Java):
 *   while (i < K) b[j++] = a[i++];     — copies K elements; j ends at K
 *   while (m--) c1++;                  — runs n times; m ends at −1
 *   while (--t > 0) c2++;              — runs T − 1 times; t ends at 0
 * Wrong options are executed mutations: the source index incremented before use (a[++i]), --m used as the test
 * (n − 1 passes), the counter assumed to stop at 0, t-- used instead of --t.
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type P = { a: number[]; K: number; n: number; T: number };
type Mut = null | "preIndex" | "predecTest" | "stopAtZero" | "postdecT";

function program(lang: Lang, p: P, mut: Mut): string {
  const ind = lang === "java" ? "        " : "    ";
  const copy = mut === "preIndex" ? "while (i < K) b[j++] = a[++i];" : "while (i < K) b[j++] = a[i++];";
  const loop1 = mut === "predecTest" ? "while (--m) c1++;" : mut === "stopAtZero" ? "while (m > 0) { m--; c1++; }" : "while (m--) c1++;";
  const loop2 = mut === "postdecT" ? "while (t-- > 0) c2++;" : "while (--t > 0) c2++;";
  const pr = lang === "c"
    ? 'printf("j=%d b=", j); for (int k = 0; k < j; k++) printf(k ? ",%d" : "%d", b[k]); printf(" c1=%d m=%d c2=%d t=%d\\n", c1, m, c2, t);'
    : lang === "cpp"
      ? 'std::cout << "j=" << j << " b="; for (int k = 0; k < j; k++) std::cout << (k ? "," : "") << b[k]; std::cout << " c1=" << c1 << " m=" << m << " c2=" << c2 << " t=" << t << std::endl;'
      : 'StringBuilder s = new StringBuilder("j=" + j + " b="); for (int k = 0; k < j; k++) s.append(k > 0 ? "," : "").append(b[k]); System.out.println(s + " c1=" + c1 + " m=" + m + " c2=" + c2 + " t=" + t);';
  const java = lang === "java";
  const lines = [
    java ? `int[] a = {${p.a.join(", ")}};` : `int a[${p.a.length}] = {${p.a.join(", ")}};`,
    java ? `int[] b = new int[${p.a.length}];` : `int b[${p.a.length}] = {0};`,
    `int K = ${p.K}, i = 0, j = 0;`,
    copy,
    `int m = ${p.n}, c1 = 0;`,
    java ? loop1.replace("while (m--)", "while (m-- != 0)").replace("while (--m)", "while (--m != 0)") : loop1,
    `int t = ${p.T}, c2 = 0;`,
    loop2,
    pr,
  ];
  const body = lines.map((l) => ind + l).join("\n");
  return lang === "c" ? C_MAIN(body) : lang === "cpp" ? CPP_MAIN(body) : JAVA_MAIN(body);
}

const LANGS: Lang[] = ["c", "cpp", "java"];

export const template: Template = {
  id: "tpl-incdec-loops",
  version: "1",
  nodeIds: ["lang.incdec.loops-indexing"],
  type: "output",
  subconcepts: ["incdec-array-index", "incdec-while-condition", "incdec-off-by-one"],
  languages: LANGS,
  seeds: 100,
  generate(seed) {
    const r = prng(seed + 6161);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const a = r.shuffle(Array.from({ length: 30 }, (_, k) => k + 1)).slice(0, 8);
    const p: P = { a, K: r.int(3, 5), n: r.int(3, 7), T: r.int(3, 7) };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["b[j++] = a[i++]", "incdec-array-index"], ["m--", "incdec-while-condition"], ["--t > 0", "incdec-off-by-one"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, p, mm)]));
    return {
      params: p,
      stem: `a = {${a.join(", ")}}. The program copies with while (i < ${p.K}) b[j++] = a[i++]; then counts with while (m--) c1++; from m = ${p.n}, and while (--t > 0) c2++; from t = ${p.T}. What is printed?`,
      difficulty,
      watchedVars: ["i", "j", "m", "t"],
      code,
      lineTags,
      mutations: [
        { tag: "incdec-index-timing", whyWrong: "This output reads a[++i], which skips a[0] and reads one place ahead. a[i++] uses the current i and then increments it.", code: mut("preIndex") },
        { tag: "while-postdec-count", whyWrong: `This output tests --m, which runs ${p.n - 1} times. while (m--) tests the OLD value, so it runs ${p.n} times.`, code: mut("predecTest") },
        { tag: "incdec-final-value", whyWrong: "This output leaves m at 0. while (m--) still decrements on the final, failing test, so m ends at −1.", code: mut("stopAtZero") },
        { tag: "incdec-while-count", whyWrong: `This output uses t-- > 0, which runs ${p.T} times and leaves t at −1. --t > 0 decrements first, so it runs ${p.T - 1} times and t ends at 0.`, code: mut("postdecT") },
      ],
      explain: (answer) => `b[j++] = a[i++] copies a[0..${p.K - 1}] and leaves j = ${p.K}. while (m--) runs ${p.n} times and leaves m = −1. while (--t > 0) runs ${p.T - 1} times and leaves t = 0. Output: ${answer}`,
    };
  },
};
