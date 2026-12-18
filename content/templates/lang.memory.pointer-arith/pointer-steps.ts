/**
 * Output questions on pointer arithmetic (C, C++). p starts at a + S; each statement uses p once, so every step
 * is well defined: x = *p++ (read, then move), y = (*p)++ (increment the element, p stays), z = *++p (move, then
 * read), w = *(p + 4) (four ELEMENTS ahead), d = p − a (distance in elements). The modified element a[S + 1]
 * is printed too. Wrong options are executed mutations: *p++ and (*p)++ swapped, arithmetic in bytes,
 * *++p read before moving, (*p)++ assumed not to change the array.
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "swap" | "bytes" | "preAsPost" | "noModify";

function program(lang: Lang, a: number[], S: number, mut: Mut): string {
  const body = [
    `    int a[${a.length}] = {${a.join(", ")}};`,
    `    int *p = a + ${S};`,
    mut === "swap" ? "    int x = (*p)++;" : "    int x = *p++;",
    mut === "swap" ? "    int y = *p++;" : mut === "noModify" ? "    int y = *p;" : "    int y = (*p)++;",
    mut === "preAsPost" ? "    int z = *p++;" : "    int z = *++p;",
    mut === "bytes" ? "    int w = *(int *)((char *)p + 4);" : "    int w = *(p + 4);",
    mut === "bytes" ? "    int d = (int)((char *)p - (char *)a);" : "    int d = (int)(p - a);",
    `    printf("x=%d y=%d z=%d w=%d d=%d a[${S + 1}]=%d\\n", x, y, z, w, d, a[${S + 1}]);`,
  ].join("\n");
  return lang === "c" ? C_MAIN(body) : CPP_MAIN(body, "", "#include <cstdio>");
}

const LANGS: Lang[] = ["c", "cpp"];

export const template: Template = {
  id: "tpl-pointer-steps",
  version: "1",
  nodeIds: ["lang.memory.pointer-arith"],
  type: "output",
  subconcepts: ["pointer-deref", "pointer-plus-int-scaled", "pointer-difference", "pointer-precedence-star-inc"],
  languages: LANGS,
  seeds: 80,
  generate(seed) {
    const r = prng(seed + 4682);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const a = r.shuffle(Array.from({ length: 40 }, (_, i) => (i + 1) * (difficulty === "easy" ? 1 : 3))).slice(0, 12);
    const S = r.int(0, 3);
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, a, S, null);
      lineTags[l] = tagLines(code[l]!, [["*p++", "pointer-precedence-star-inc"], ["(*p)++", "pointer-precedence-star-inc"], ["*++p", "pointer-deref"], ["p + 4", "pointer-plus-int-scaled"], ["p - a", "pointer-difference"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, a, S, mm)]));
    return {
      params: { a, S },
      stem: `int a[12] = {${a.join(", ")}}; int *p = a + ${S}; then x = *p++; y = (*p)++; z = *++p; w = *(p + 4); d = p − a. Assume 4-byte int. What is printed?`,
      difficulty,
      watchedVars: ["p", "x", "y", "z", "w"],
      code,
      lineTags,
      mutations: [
        { tag: "star-inc-precedence", whyWrong: "This output swaps *p++ and (*p)++. Postfix ++ binds tighter than *, so *p++ reads *p and then moves p; (*p)++ increments the element and leaves p where it is.", code: mut("swap") },
        { tag: "pointer-byte-arith", whyWrong: "This output moves and measures in bytes. p + 4 points four ELEMENTS ahead (16 bytes for 4-byte int), and p − a counts elements.", code: mut("bytes") },
        { tag: "pointer-deref-off", whyWrong: "This output reads *++p before p moves. Prefix ++ moves p first, then * reads the new position.", code: mut("preAsPost") },
        { tag: "star-inc-precedence", whyWrong: "This output leaves the array unchanged after (*p)++. That expression increments the element p points to (a[S + 1]); y gets the old value.", code: mut("noModify") },
      ],
      explain: (answer) => `x reads a[${S}] and p moves to a + ${S + 1}; y reads a[${S + 1}] and increments it; z moves p to a + ${S + 2} and reads it; w is a[${S + 6}]; d = ${S + 2}. Output: ${answer}`,
    };
  },
};
