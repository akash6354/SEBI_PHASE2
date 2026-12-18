/**
 * Output questions on operator precedence and associativity, using expressions that mean the same in C, C++,
 * Java and Python (non-negative integers only):
 *   e1 = a + b * c        (* before +)
 *   e2 = a - b - c        (left associative)
 *   e3 = a * b % c        (same level, left to right: (a * b) % c)
 *   e4 = a + b % c        (% before +)
 * Wrong options are executed mutations, each applying one misreading: strict left-to-right for e1, right
 * association for e2, % before * for e3, + before % for e4.
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "flat" | "rightMinus" | "modFirst" | "shiftFirst";

function exprs(mut: Mut): string[] {
  return [
    mut === "flat" ? "(a + b) * c" : "a + b * c",
    mut === "rightMinus" ? "a - (b - c)" : "a - b - c",
    mut === "modFirst" ? "a * (b % c)" : "a * b % c",
    mut === "shiftFirst" ? "(a + b) % c" : "a + b % c",
  ];
}

function program(lang: Lang, a: number, b: number, c: number, mut: Mut): string {
  const es = exprs(mut);
  if (lang === "python") return [`a, b, c = ${a}, ${b}, ${c}`, `print(${es.join(", ")})`].join("\n");
  const ind = lang === "java" ? "        " : "    ";
  const decl = `${ind}int a = ${a}, b = ${b}, c = ${c};`;
  if (lang === "c") return C_MAIN(`${decl}\n${ind}printf("%d %d %d %d\\n", ${es.join(", ")});`);
  if (lang === "cpp") return CPP_MAIN(`${decl}\n${ind}std::cout << ${es.map((e) => `(${e})`).join(' << " " << ')} << std::endl;`);
  return JAVA_MAIN(`${decl}\n${ind}System.out.println(${es.map((e) => `(${e})`).join(' + " " + ')});`);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-precedence-assoc",
  version: "1",
  nodeIds: ["lang.ops.precedence"],
  type: "output",
  subconcepts: ["arith-precedence", "assignment-right-assoc"],
  languages: LANGS,
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 6543);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const a = r.int(2, 9), b = r.int(2, 6), c = r.int(2, 7);
    if (b - c === 0 || (a * b) % c === a * (b % c) || (a + b) % c === a + (b % c)) return null;
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, a, b, c, null);
      lineTags[l] = tagLines(code[l]!, [["a + b * c", "arith-precedence"], ["a - b - c", "assignment-right-assoc"], ["a + b % c", "arith-precedence"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, a, b, c, mm)]));
    return {
      params: { a, b, c },
      stem: `a = ${a}, b = ${b}, c = ${c}. The program prints a + b * c, a - b - c, a * b % c and a + b % c. What is printed?`,
      difficulty,
      watchedVars: [],
      code,
      lineTags,
      mutations: [
        { tag: "precedence-misread", whyWrong: "This output evaluates a + b * c left to right. * binds tighter than +, so b * c is computed first.", code: mut("flat") },
        { tag: "precedence-misread", whyWrong: "This output groups a - b - c from the right. Subtraction is left associative: (a - b) - c.", code: mut("rightMinus") },
        { tag: "precedence-misread", whyWrong: "This output does % before *. They have the same precedence and associate left to right: (a * b) % c.", code: mut("modFirst") },
        { tag: "precedence-misread", whyWrong: "This output adds before taking the remainder. % binds tighter than +, so a + b % c means a + (b % c).", code: mut("shiftFirst") },
      ],
      explain: (answer) => `* and % share a level above + and −; operators on the same level associate left to right. So a + b·c, (a − b) − c, (a·b) % c and a + (b % c). Output: ${answer}`,
    };
  },
};
