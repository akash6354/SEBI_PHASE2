/**
 * Output questions on the call stack: f(n) prints n before recursing on n − s and prints n·10 after the call
 * returns; the base case (n <= B) prints '#'. Wrong options are executed mutations: the "after" print moved
 * before the call (unwinding order confused), base test shifted (< instead of <=), one shared variable instead
 * of a per-frame parameter, the after-call print dropped.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "unwind" | "baseShift" | "shared" | "noPost";

function program(lang: Lang, n0: number, s: number, B: number, mut: Mut): string {
  const test = mut === "baseShift" ? `n < ${B}` : `n <= ${B}`;
  const postVal = mut === "shared" ? "cur * 10" : "n * 10";
  if (lang === "python") {
    const body = [
      "def f(n):",
      ...(mut === "shared" ? ["    global cur", "    cur = n"] : []),
      `    if ${test}:`,
      "        out.append(\"#\")",
      "        return",
      "    out.append(str(n))",
      ...(mut === "unwind" ? [`    out.append(str(${postVal}))`] : []),
      `    f(n - ${s})`,
      ...(mut === "unwind" || mut === "noPost" ? [] : [`    out.append(str(${postVal}))`]),
    ];
    return ["out = []", ...(mut === "shared" ? ["cur = 0"] : []), ...body, `f(${n0})`, "print(\" \".join(out))"].join("\n");
  }
  const say = lang === "c" ? (x: string) => `printf("%s%d", sep, ${x}); sep = " ";`
    : lang === "cpp" ? (x: string) => `std::cout << sep << ${x}; sep = " ";`
      : (x: string) => `System.out.print(sep + ${x}); sep = " ";`;
  const hash = lang === "c" ? 'printf("%s#", sep); sep = " ";' : lang === "cpp" ? 'std::cout << sep << "#"; sep = " ";' : 'System.out.print(sep + "#"); sep = " ";';
  const st = lang === "java" ? "static " : "";
  const fn = [
    `${st}void f(int n) {`,
    ...(mut === "shared" ? ["    cur = n;"] : []),
    `    if (${test}) { ${hash} return; }`,
    `    ${say("n")}`,
    ...(mut === "unwind" ? [`    ${say(postVal)}`] : []),
    `    f(n - ${s});`,
    ...(mut === "unwind" || mut === "noPost" ? [] : [`    ${say(postVal)}`]),
    "}",
  ];
  const globals = [lang === "java" ? 'static String sep = "";' : 'const char *sep = "";', ...(mut === "shared" ? [`${st}int cur = 0;`] : [])];
  if (lang === "java") {
    return ["public class Main {", ...[...globals, ...fn].map((x) => "    " + x), "    public static void main(String[] args) {", `        f(${n0});`, "        System.out.println();", "    }", "}"].join("\n");
  }
  return [
    lang === "c" ? "#include <stdio.h>" : "#include <iostream>",
    ...globals,
    ...fn,
    lang === "c" ? "int main(void) {" : "int main() {",
    `    f(${n0});`,
    lang === "c" ? '    printf("\\n");' : "    std::cout << std::endl;",
    "    return 0;",
    "}",
  ].join("\n");
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-pre-post-recursion",
  version: "1",
  nodeIds: ["lang.recursion.basics"],
  type: "output",
  subconcepts: ["recursion-base-case", "recursion-call-stack", "recursion-unwinding-order", "print-before-after-call"],
  languages: LANGS,
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 1357);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const s = { easy: 1, medium: r.int(1, 2), hard: r.int(2, 3), exam_plus: r.int(2, 3) }[difficulty];
    const B = r.int(0, 2);
    const depth = { easy: 3, medium: 3, hard: 4, exam_plus: 4 }[difficulty];
    // choose n0 so that n0 − depth·s lands exactly on B for some instances and inside (B − s, B) for others,
    // which is where the base-case boundary matters
    const n0 = B + depth * s + (r.chance(0.5) ? 0 : r.int(1, s));
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, n0, s, B, null);
      lineTags[l] = tagLines(code[l]!, [[`n <= ${B}`, "recursion-base-case"], [`f(n - ${s})`, "recursion-call-stack"], ["n * 10", "recursion-unwinding-order"], ["(n)", "print-before-after-call"], ["str(n)", "print-before-after-call"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, n0, s, B, mm)]));
    return {
      params: { n0, s, B },
      stem: `f(n) prints n, calls f(n − ${s}), then prints n·10; when n <= ${B} it prints # and returns. f(${n0}) is called. What is printed?`,
      difficulty,
      watchedVars: ["n"],
      code,
      lineTags,
      mutations: [
        { tag: "recursion-unwind-order", whyWrong: "This output runs the after-call print before going deeper. Statements after the recursive call wait until that call (and everything below it) returns, so the ×10 values come out in reverse order at the end.", code: mut("unwind") },
        { tag: "recursion-base-case", whyWrong: `This output stops only when n < ${B}, one step later than the real test n <= ${B}.`, code: mut("baseShift") },
        { tag: "recursion-shared-locals", whyWrong: "This output assumes every call shares one n, so all after-call prints show the deepest value. Each call has its own frame with its own n.", code: mut("shared") },
        { tag: "recursion-unwind-order", whyWrong: "This output never runs the code after the recursive call. When the deeper call returns, the caller resumes and prints its own n·10.", code: mut("noPost") },
      ],
      explain: (answer) => "Going down, each call prints its n before recursing; at the base case # is printed; coming back up, each frame resumes after its call and prints its own n·10, deepest first. Output: " + answer,
    };
  },
};
