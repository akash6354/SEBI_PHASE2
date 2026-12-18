/**
 * Output questions on compound assignment: x op= expr means x = x op (expr) — the whole right-hand side is
 * evaluated first. A sequence x *= a + b; x -= c - d; x /= e (Python //=); x %= f runs on a positive int, and
 * each intermediate value is printed. Wrong options are executed mutations: *= expanded as x * a + b, -= expanded
 * as x - c - d, operands reversed for -= and /=.
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type P = { s: number; a: number; b: number; c: number; d: number; e: number; f: number };
type Mut = null | "mulExpand" | "subExpand" | "reversed";

function steps(p: P, mut: Mut, py: boolean): string[] {
  const div = py ? "//" : "/";
  return [
    mut === "mulExpand" ? `x = x * ${p.a} + ${p.b}` : `x *= ${p.a} + ${p.b}`,
    mut === "subExpand" ? `x = x - ${p.c} - ${p.d}` : mut === "reversed" ? `x = (${p.c} - ${p.d}) - x` : `x -= ${p.c} - ${p.d}`,
    mut === "reversed" ? `x = ${p.e} ${div} x if x != 0 else 0`.replace(" if x != 0 else 0", py ? " if x != 0 else 0" : "") : `x ${div}= ${p.e}`,
    `x %= ${p.f}`,
  ];
}

function cLike(lang: Lang, p: P, mut: Mut): string {
  const ind = lang === "java" ? "        " : "    ";
  const say = lang === "c" ? 'printf(" %d", x);' : lang === "cpp" ? 'std::cout << " " << x;' : 'System.out.print(" " + x);';
  const st = steps(p, mut, false).map((s) => (mut === "reversed" && s.startsWith(`x = ${p.e} /`) ? `x = (x != 0) ? ${p.e} / x : 0` : s));
  const lines = [`int x = ${p.s};`, lang === "c" ? 'printf("x:");' : lang === "cpp" ? 'std::cout << "x:";' : 'System.out.print("x:");', ...st.flatMap((s) => [`${s};`, say]), lang === "c" ? 'printf("\\n");' : lang === "cpp" ? "std::cout << std::endl;" : "System.out.println();"];
  const body = lines.map((l) => ind + l).join("\n");
  return lang === "c" ? C_MAIN(body) : lang === "cpp" ? CPP_MAIN(body) : JAVA_MAIN(body);
}

function python(p: P, mut: Mut): string {
  return [`x = ${p.s}`, "out = []", ...steps(p, mut, true).flatMap((s) => [s, "out.append(str(x))"]), 'print("x: " + " ".join(out))'].join("\n");
}

function program(lang: Lang, p: P, mut: Mut): string {
  return lang === "python" ? python(p, mut) : cLike(lang, p, mut);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-compound-sequence",
  version: "1",
  nodeIds: ["lang.ops.compound-assign"],
  type: "output",
  subconcepts: ["compound-assign-semantics"],
  languages: LANGS,
  seeds: 100,
  generate(seed) {
    const r = prng(seed + 9871);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const p: P = { s: r.int(3, 9), a: r.int(2, 5), b: r.int(1, 4), c: r.int(5, 9), d: r.int(1, 4), e: r.int(2, 5), f: r.int(5, 9) };
    // keep every intermediate value positive so all languages agree on / and %
    let x = p.s * (p.a + p.b); x -= p.c - p.d;
    if (x <= 0) return null;
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["*=", "compound-assign-semantics"], ["-=", "compound-assign-semantics"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, p, mm)]));
    return {
      params: p,
      stem: `x = ${p.s}; then x *= ${p.a} + ${p.b}; x -= ${p.c} - ${p.d}; x /= ${p.e} (integer division; Python //=); x %= ${p.f}. x is printed after each step. What is printed?`,
      difficulty,
      watchedVars: ["x"],
      code,
      lineTags,
      mutations: [
        { tag: "compound-assign-expansion", whyWrong: `This output expands x *= ${p.a} + ${p.b} as x * ${p.a} + ${p.b}. A compound assignment evaluates the whole right-hand side first: x = x * (${p.a} + ${p.b}).`, code: mut("mulExpand") },
        { tag: "compound-assign-expansion", whyWrong: `This output expands x -= ${p.c} - ${p.d} as x − ${p.c} − ${p.d}. It means x = x − (${p.c} − ${p.d}).`, code: mut("subExpand") },
        { tag: "compound-operand-order", whyWrong: "This output puts the right-hand side first (expr − x, expr / x). x op= expr keeps x on the left: x = x op (expr).", code: mut("reversed") },
      ],
      explain: (answer) => "x op= expr is x = x op (expr): the right-hand side is computed in full, then combined with the current x. Output: " + answer,
    };
  },
};
