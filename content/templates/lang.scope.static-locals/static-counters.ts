/**
 * Output questions on static local variables (C, C++): f and g each keep their own static counter (initialised
 * once, before the first call), plus an ordinary local that starts fresh on every call. A sequence of calls
 * prints counter:local after each one. Wrong options are executed mutations: the static reset on every call,
 * the ordinary local persisting too, one counter shared by both functions.
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "reset" | "autoPersists" | "shared";

function program(lang: Lang, f0: number, g0: number, calls: ["f" | "g", number][], mut: Mut): string {
  const st = mut === "reset" ? "" : "static ";
  const tst = mut === "autoPersists" ? "static " : "";
  const fn = (name: string, init: number) =>
    mut === "shared"
      ? `void ${name}(int x) {\n    ${tst}int t = 0;\n    c += x;\n    t += x;\n    say(c, t);\n}`
      : `void ${name}(int x) {\n    ${st}int c = ${init};\n    ${tst}int t = 0;\n    c += x;\n    t += x;\n    say(c, t);\n}`;
  const say = lang === "c"
    ? 'void say(int c, int t) { printf("%s%d:%d", sep, c, t); sep = " "; }'
    : 'void say(int c, int t) { std::cout << sep << c << ":" << t; sep = " "; }';
  const head = ['const char *sep = "";', ...(mut === "shared" ? [`int c = ${f0};`] : []), say, fn("f", f0), fn("g", g0)].join("\n");
  const body = [...calls.map(([n, x]) => `    ${n}(${x});`), lang === "c" ? '    printf("\\n");' : "    std::cout << std::endl;"].join("\n");
  return lang === "c" ? C_MAIN(body, head) : CPP_MAIN(body, head);
}

const LANGS: Lang[] = ["c", "cpp"];

export const template: Template = {
  id: "tpl-static-counters",
  version: "1",
  nodeIds: ["lang.scope.static-locals"],
  type: "output",
  subconcepts: ["static-local-persistence", "static-init-once"],
  languages: LANGS,
  seeds: 80,
  generate(seed) {
    const r = prng(seed + 2469);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const f0 = r.int(0, 5), g0 = r.int(10, 20);
    const n = { easy: 3, medium: 4, hard: 5, exam_plus: 6 }[difficulty];
    const calls: ["f" | "g", number][] = Array.from({ length: n }, () => [r.chance(0.5) ? "f" : "g", r.int(1, 5)]);
    if (!calls.some((c) => c[0] === "f") || !calls.some((c) => c[0] === "g")) return null;
    if (calls.filter((c) => c[0] === "f").length < 2 && calls.filter((c) => c[0] === "g").length < 2) return null;
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, f0, g0, calls, null);
      lineTags[l] = tagLines(code[l]!, [["static int c", "static-local-persistence"], ["c += x", "static-init-once"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, f0, g0, calls, mm)]));
    return {
      params: { f0, g0, calls },
      stem: `f has static int c = ${f0}; g has static int c = ${g0}; each also has an ordinary local t = 0. Each call adds its argument to both and prints c:t. Calls: ${calls.map(([nm, x]) => `${nm}(${x})`).join(", ")}. What is printed?`,
      difficulty,
      watchedVars: ["c", "t"],
      code,
      lineTags,
      mutations: [
        { tag: "static-local-reset", whyWrong: "This output re-initialises c on every call. A static local is initialised once, before the first call, and keeps its value between calls.", code: mut("reset") },
        { tag: "auto-local-persists", whyWrong: "This output lets the ordinary local t keep its value too. A non-static local is created fresh (t = 0) on every call.", code: mut("autoPersists") },
        { tag: "static-shared-across-functions", whyWrong: "This output uses one counter for both functions. Each function's static local is its own variable; f's c and g's c are separate.", code: mut("shared") },
      ],
      explain: (answer) => `f's c starts at ${f0} and g's c at ${g0}, each initialised once and kept between calls; t restarts at 0 on every call, so t always equals the argument. Output: ${answer}`,
    };
  },
};
