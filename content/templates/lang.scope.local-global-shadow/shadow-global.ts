/**
 * Output questions on local vs global scope and shadowing: a global g; shadow() declares its own local g, changes
 * it and prints it (the global is untouched); bump() changes the GLOBAL g (Python needs `global g`); main calls
 * shadow, then bump (twice at the harder levels), then prints the global.
 * Wrong options are executed mutations: the shadowing assignment treated as overwriting the global, the change
 * in bump treated as staying local (as if `global` were ignored), and the local in shadow treated as starting
 * from the global's value.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type P = { A: number; B: number; K: number; M: number; bumps: number };
type Mut = null | "overwrite" | "globalIgnored" | "startsFromGlobal";

function cFamily(lang: "c" | "cpp", p: P, mut: Mut): string {
  const pr = (label: string, v: string) => lang === "c" ? `printf("${label}=%d\\n", ${v});` : `std::cout << "${label}=" << ${v} << std::endl;`;
  const shadowBody = mut === "overwrite"
    ? [`    g = ${p.B};`, `    g += ${p.K};`, "    " + pr("in", "g")]
    : mut === "startsFromGlobal"
      ? [`    int h = g;`, `    h += ${p.K};`, "    " + pr("in", "h")]
      : [`    int g = ${p.B};`, `    g += ${p.K};`, "    " + pr("in", "g")];
  const bumpBody = mut === "globalIgnored" ? [`    int h = g + ${p.M};`, "    (void)h;"] : [`    g += ${p.M};`];
  return [
    lang === "c" ? "#include <stdio.h>" : "#include <iostream>",
    `int g = ${p.A};`,
    lang === "c" ? "void shadow(void) {" : "void shadow() {",
    ...shadowBody,
    "}",
    lang === "c" ? "void bump(void) {" : "void bump() {",
    ...bumpBody,
    "}",
    lang === "c" ? "int main(void) {" : "int main() {",
    "    shadow();",
    ...Array.from({ length: p.bumps }, () => "    bump();"),
    "    " + pr("g", "g"),
    "    return 0;",
    "}",
  ].join("\n");
}

function java(p: P, mut: Mut): string {
  const shadowBody = mut === "overwrite"
    ? [`        g = ${p.B};`, `        g += ${p.K};`, '        System.out.println("in=" + g);']
    : mut === "startsFromGlobal"
      ? ["        int h = g;", `        h += ${p.K};`, '        System.out.println("in=" + h);']
      : [`        int g = ${p.B};`, `        g += ${p.K};`, '        System.out.println("in=" + g);'];
  const bumpBody = mut === "globalIgnored" ? [`        int h = g + ${p.M};`] : [`        g += ${p.M};`];
  return [
    "public class Main {",
    `    static int g = ${p.A};`,
    "    static void shadow() {",
    ...shadowBody,
    "    }",
    "    static void bump() {",
    ...bumpBody,
    "    }",
    "    public static void main(String[] args) {",
    "        shadow();",
    ...Array.from({ length: p.bumps }, () => "        bump();"),
    '        System.out.println("g=" + g);',
    "    }",
    "}",
  ].join("\n");
}

function python(p: P, mut: Mut): string {
  const shadowBody = mut === "overwrite"
    ? ["    global g", `    g = ${p.B}`, `    g += ${p.K}`, '    print(f"in={g}")']
    : mut === "startsFromGlobal"
      ? ["    h = g", `    h += ${p.K}`, '    print(f"in={h}")']
      : [`    g = ${p.B}`, `    g += ${p.K}`, '    print(f"in={g}")'];
  const bumpBody = mut === "globalIgnored" ? [`    h = g + ${p.M}`] : ["    global g", `    g += ${p.M}`];
  return [
    `g = ${p.A}`,
    "def shadow():",
    ...shadowBody,
    "def bump():",
    ...bumpBody,
    "shadow()",
    ...Array.from({ length: p.bumps }, () => "bump()"),
    'print(f"g={g}")',
  ].join("\n");
}

function program(lang: Lang, p: P, mut: Mut): string {
  return lang === "python" ? python(p, mut) : lang === "java" ? java(p, mut) : cFamily(lang, p, mut);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-shadow-global",
  version: "1",
  nodeIds: ["lang.scope.local-global-shadow"],
  type: "output",
  subconcepts: ["shadowing", "global-keyword-python", "block-scope"],
  languages: LANGS,
  seeds: 100,
  generate(seed) {
    const r = prng(seed + 2424);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const A = r.int(1, 20), B = r.int(21, 60), K = r.int(2, 9), M = r.int(2, 9);
    if (B + K === A + M) return null;
    const bumps = difficulty === "easy" || difficulty === "medium" ? 1 : 2;
    const p: P = { A, B, K, M, bumps };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [[`int g = ${B}`, "shadowing"], [`g = ${B}`, "shadowing"], ["global g", "global-keyword-python"], [`g += ${M}`, "block-scope"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, p, mm)]));
    return {
      params: p,
      stem: `A global g starts at ${A}. shadow() works on its own local g (starting at ${B}) and prints it; bump() adds ${M} to the global g${bumps === 2 ? " and is called twice" : ""}. Finally the global g is printed. What is printed?`,
      difficulty,
      watchedVars: ["g"],
      code,
      lineTags,
      mutations: [
        { tag: "shadow-overwrites-outer", whyWrong: "This output lets shadow() change the global. Its g is a separate local variable that hides the global only inside the function.", code: mut("overwrite") },
        { tag: "global-keyword-ignored", whyWrong: `This output keeps bump()'s change local, so g stays ${A}. bump() updates the global g (in Python because of the global statement).`, code: mut("globalIgnored") },
        { tag: "unboundlocal-ignored", whyWrong: `This output starts shadow()'s local from the global value ${A}. The local g is a new variable initialised to ${B}; it does not copy the global.`, code: mut("startsFromGlobal") },
      ],
      explain: (answer) => `Inside shadow(), the local g (${B} + ${K} = ${B + K}) hides the global and disappears when the function returns. bump() changes the global: ${A} + ${M}${bumps === 2 ? ` + ${M}` : ""} = ${A + M * bumps}. Output:\n${answer}`,
    };
  },
};
