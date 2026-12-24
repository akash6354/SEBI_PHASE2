/**
 * Trace questions on a chain of compound assignments: x = a; x *= b + c; x -= d; y = x; y %= e; x += y. Each
 * step uses the CURRENT value and keeps the variable on the left. Wrong options are executed mutations:
 * x *= b + c read as x = x * b + c, x -= d read as x = d − x, and a later step using the original value of x.
 */
import { cppProg, javaProg, programTemplate } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type P = { a: number; b: number; c: number; d: number; e: number };

function program(lang: Lang, p: P, mut: string | null): string {
  const py = lang === "python";
  const end = py ? "" : ";";
  const decl = py ? "" : "int ";
  const lines = [
    `${decl}x = ${p.a}${end}`,
    `${decl}orig = x${end}`,
    mut === "expansion" ? `x = x * ${p.b} + ${p.c}${end}` : `x *= ${p.b} + ${p.c}${end}`,
    mut === "operandOrder" ? `x = ${p.d} - x${end}` : `x -= ${p.d}${end}`,
    mut === "stale" ? `${decl}y = orig${end}` : `${decl}y = x${end}`,
    `y %= ${p.e}${end}`,
    `x += y${end}`,
    py ? "print(x, y, orig)" : lang === "java" ? 'System.out.println(x + " " + y + " " + orig);' : 'std::cout << x << " " << y << " " << orig << std::endl;',
  ];
  if (py) return lines.join("\n");
  return lang === "java" ? javaProg(lines) : cppProg(lines);
}

export const template = programTemplate<P>({
  id: "tpl-compound-chain",
  nodeIds: ["lang.ops.compound-assign"],
  type: "trace",
  subconcepts: ["compound-assign-semantics"],
  languages: ["cpp", "java", "python"],
  salt: 9601,
  build(r) {
    const a = r.int(2, 9), b = r.int(2, 5), c = r.int(1, 4);
    const d = r.int(1, 9), e = r.int(3, 7);
    if (a * (b + c) - d <= 0) return null;
    return { a, b, c, d, e };
  },
  program,
  stem: (p) => `x = ${p.a}; orig = x; x *= ${p.b} + ${p.c}; x -= ${p.d}; y = x; y %= ${p.e}; x += y. The program prints x, y and orig. What is printed?`,
  watchedVars: ["x", "y"],
  lineTags: [["*=", "compound-assign-semantics"]],
  mutations: (p) => [
    { mut: "expansion", tag: "compound-assign-expansion", whyWrong: `This output reads x *= ${p.b} + ${p.c} as x = x * ${p.b} + ${p.c}. The whole right side is evaluated first: x = x * (${p.b} + ${p.c}).` },
    { mut: "operandOrder", tag: "compound-operand-order", whyWrong: `This output computes ${p.d} − x. x -= ${p.d} means x = x − ${p.d}; the variable stays on the left.` },
    { mut: "stale", tag: "compound-sequence-stale", whyWrong: "This output copies the ORIGINAL x into y. By then x has already been changed by the two compound assignments." },
  ],
  explain: (p, answer) => `x op= e means x = x op (e) using x's value at that moment: ${p.a} → ${p.a * (p.b + p.c)} → ${p.a * (p.b + p.c) - p.d}; y takes that value mod ${p.e}, then x adds y. Output: ${answer}`,
});
