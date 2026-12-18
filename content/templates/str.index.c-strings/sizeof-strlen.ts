/**
 * Output questions on C strings (C and C++): sizeof of a char array includes the '\0', strlen does not; sizeof
 * of a fixed buffer is its declared size; sizeof of a char pointer is the pointer size (8 on the assumed 64-bit
 * Linux); writing '\0' into the middle truncates the string for strlen/strcat. The correct answer comes from
 * execution; each wrong option is a small program printing what a learner with that misreading predicts.
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

const WORDS = ["SEBI", "BOND", "TRADE", "MARKET", "EQUITY", "LEDGER", "STOCKS", "CREDIT", "FUTURE", "OPTION"];

type V = { ss: number; ls: number; st: number; lt: number; sp: number; ls2: number; t: string; lt2: number };
const fmt = (v: V) => `sizeof(s)=${v.ss} strlen(s)=${v.ls} sizeof(t)=${v.st} strlen(t)=${v.lt} sizeof(p)=${v.sp}\nafter: strlen(s)=${v.ls2} t=${v.t} strlen(t)=${v.lt2}`;

function program(lang: Lang, w: string, tw: string, tsz: number, k: number): string {
  const body = [
    `    char s[] = "${w}";`,
    `    char t[${tsz}] = "${tw}";`,
    "    const char *p = s;",
    '    printf("sizeof(s)=%zu strlen(s)=%zu sizeof(t)=%zu strlen(t)=%zu sizeof(p)=%zu\\n", sizeof(s), strlen(s), sizeof(t), strlen(t), sizeof(p));',
    `    s[${k}] = '\\0';`,
    "    strcat(t, p);",
    '    printf("after: strlen(s)=%zu t=%s strlen(t)=%zu\\n", strlen(s), t, strlen(t));',
  ].join("\n");
  return lang === "c" ? C_MAIN(body, "", "#include <stdio.h>\n#include <string.h>") : CPP_MAIN(body, "", "#include <cstdio>\n#include <cstring>");
}

function literal(lang: Lang, text: string): string {
  const lines = text.split("\n").map((l) => `    printf("${l}\\n");`).join("\n");
  return lang === "c" ? C_MAIN(lines) : CPP_MAIN(lines, "", "#include <cstdio>");
}

const LANGS: Lang[] = ["c", "cpp"];

export const template: Template = {
  id: "tpl-c-sizeof-strlen",
  version: "1",
  nodeIds: ["str.index.c-strings"],
  type: "output",
  subconcepts: ["null-terminator", "strlen-vs-sizeof", "char-array-vs-literal-pointer", "string-functions-c", "buffer-size-plus-one"],
  languages: LANGS,
  seeds: 80,
  generate(seed) {
    const r = prng(seed + 9753);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const w = WORDS[r.int(0, WORDS.length - 1)];
    const tw = ["ab", "xy", "Q", "ok"][r.int(0, 3)];
    const tsz = r.int(10, 16);
    const k = r.int(1, w.length - 2);
    const L = w.length;
    const truth: V = { ss: L + 1, ls: L, st: tsz, lt: tw.length, sp: 8, ls2: k, t: tw + w.slice(0, k), lt2: tw.length + k };
    if (tw.length + L + 1 > tsz) return null; // even the untruncated concatenation must fit
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, w, tw, tsz, k);
      lineTags[l] = tagLines(code[l]!, [["char s[]", "buffer-size-plus-one"], ["sizeof(s), strlen(s)", "strlen-vs-sizeof"], ["const char *p", "char-array-vs-literal-pointer"], ["'\\0'", "null-terminator"], ["strcat", "string-functions-c"]]);
    }
    const lit = (v: V) => Object.fromEntries(LANGS.map((l) => [l, literal(l, fmt(v))]));
    return {
      params: { w, tw, tsz, k },
      stem: `char s[] = "${w}"; char t[${tsz}] = "${tw}"; p points to s. Then s[${k}] = '\\0' and strcat(t, p). Assume 64-bit Linux (8-byte pointers). What is printed?`,
      difficulty,
      watchedVars: ["s", "t"],
      code,
      lineTags,
      mutations: [
        { tag: "sizeof-equals-strlen", whyWrong: "This output treats sizeof as the string length. sizeof(s) is the array size including the '\\0' (length + 1), and sizeof(t) is the declared buffer size.", code: lit({ ...truth, ss: L, st: tw.length }) },
        { tag: "buffer-size-plus-one", whyWrong: `This output forgets the terminator in sizeof(s). char s[] = "${w}" needs ${L} + 1 bytes.`, code: lit({ ...truth, ss: L }) },
        { tag: "sizeof-pointer-is-array", whyWrong: "This output gives sizeof(p) as the size of the array it points to. p is a pointer, so sizeof(p) is the pointer size (8 here).", code: lit({ ...truth, sp: L + 1 }) },
        { tag: "null-terminator-forgotten", whyWrong: `This output ignores the '\\0' written at index ${k}. String functions stop at the first '\\0', so s now has length ${k} and strcat copies only those characters.`, code: lit({ ...truth, ls2: L, t: tw + w, lt2: tw.length + L }) },
      ],
      explain: (answer) => `sizeof(s) = ${L} + 1 (the '\\0' counts), strlen(s) = ${L}; sizeof(t) = ${tsz} (declared size); sizeof(p) = 8 (a pointer). After s[${k}] = '\\0', strlen(s) = ${k} and strcat appends just those ${k} characters. Output:\n${answer}`,
    };
  },
};
