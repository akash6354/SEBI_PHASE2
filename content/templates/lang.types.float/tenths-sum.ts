/**
 * Output questions on floating-point traps: 0.1 added N times compared with N / 10 using == and with a
 * tolerance, the sum printed in full, and integer vs floating division of a / b. Wrong options are executed
 * mutations: the sum taken as exact, the sum printed as if rounded to one decimal, and the division done in
 * integers before converting.
 */
import { cppProg, javaProg, programTemplate } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type P = { N: number; a: number; b: number };

function program(lang: Lang, p: P, mut: string | null): string {
  if (lang === "python") {
    return [
      "total = 0.0",
      `for _ in range(${p.N}):`,
      "    total += 0.1",
      ...(mut === "exact" ? [`total = ${p.N} / 10`] : []),
      mut === "rounded" ? 'shown = f"{total:.1f}"' : "shown = total",
      `ratio = ${mut === "intDiv" ? `float(${p.a} // ${p.b})` : `${p.a} / ${p.b}`}`,
      `print(total == ${p.N} / 10, abs(total - ${p.N} / 10) < 1e-9, shown, ratio)`,
    ].join("\n");
  }
  if (lang === "cpp") {
    return cppProg([
      "double total = 0.0;",
      `for (int i = 0; i < ${p.N}; i++) total += 0.1;`,
      ...(mut === "exact" ? [`total = ${p.N} / 10.0;`] : []),
      "std::ostringstream shown;",
      mut === "rounded" ? "shown << std::fixed << std::setprecision(1) << total;" : "shown << std::setprecision(17) << total;",
      `double ratio = ${mut === "intDiv" ? `(double) (${p.a} / ${p.b})` : `(double) ${p.a} / ${p.b}`};`,
      `std::cout << std::boolalpha << (total == ${p.N} / 10.0) << " " << (std::fabs(total - ${p.N} / 10.0) < 1e-9) << " " << shown.str() << " " << ratio << std::endl;`,
    ], "", "#include <cmath>\n#include <iomanip>\n#include <iostream>\n#include <sstream>");
  }
  return javaProg([
    "double total = 0.0;",
    `for (int i = 0; i < ${p.N}; i++) total += 0.1;`,
    ...(mut === "exact" ? [`total = ${p.N} / 10.0;`] : []),
    mut === "rounded" ? 'String shown = String.format("%.1f", total);' : "String shown = String.valueOf(total);",
    `double ratio = ${mut === "intDiv" ? `(double) (${p.a} / ${p.b})` : `(double) ${p.a} / ${p.b}`};`,
    `System.out.println((total == ${p.N} / 10.0) + " " + (Math.abs(total - ${p.N} / 10.0) < 1e-9) + " " + shown + " " + ratio);`,
  ]);
}

export const template = programTemplate<P>({
  id: "tpl-tenths-sum",
  nodeIds: ["lang.types.float"],
  type: "output",
  subconcepts: ["float-representation", "float-equality", "int-float-mixing", "float-formatting"],
  languages: ["cpp", "java", "python"],
  salt: 5417,
  build(r) {
    const N = r.pick([3, 8, 9, 10]);
    const b = r.pick([2, 4, 8]);
    const a = b * r.int(1, 5) + r.int(1, b - 1);
    return { N, a, b };
  },
  program,
  stem: (p) => `total starts at 0.0 and 0.1 is added to it ${p.N} times. The program prints total == ${p.N}/10, whether |total − ${p.N}/10| < 1e-9, total itself, and ${p.a} / ${p.b} computed in floating point. What is printed?`,
  watchedVars: ["total"],
  lineTags: [["total += 0.1", "float-representation"], ["== ", "float-equality"]],
  mutations: (p) => [
    { mut: "exact", tag: "float-exact-equality", whyWrong: `This output treats the sum as exact. 0.1 has no exact binary representation, so adding it ${p.N} times drifts slightly and == fails; compare with a tolerance.` },
    { mut: "rounded", tag: "float-format-assumed", whyWrong: "This output shows the sum rounded to one decimal. Printing a double shows the shortest digits that identify it, which here reveals the error." },
    { mut: "intDiv", tag: "cast-after-division", whyWrong: `This output divides ${p.a} by ${p.b} in integers first and converts afterwards, losing the fraction. Make one operand floating-point before dividing.` },
  ],
  explain: (p, answer) => `Each 0.1 is stored as the nearest binary fraction, so the running sum is off by a tiny amount; == is false but a tolerance check passes. ${p.a} / ${p.b} with a floating operand keeps the fraction. Output: ${answer}`,
});
