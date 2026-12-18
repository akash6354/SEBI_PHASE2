/**
 * Output questions on recursive fast (modular) exponentiation: pw(x, n) squares pw(x, n/2) and multiplies by
 * x once more when n is odd, counting every multiplication. Prints the result and the count. Wrong options are
 * executed mutations: half power computed twice, odd case dropped, extra factor on even n, naive loop.
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "halfTwice" | "oddDrop" | "evenExtra" | "naive";

function cLike(lang: Lang, x: number, n: number, m: number, mut: Mut): string {
  const st = lang === "java" ? "static " : "";
  const odd = mut === "evenExtra" ? "n % 2 == 0" : "n % 2 == 1";
  const fn = mut === "naive"
    ? [`${st}int pw(int x, int n, int m) {`, "    int r = 1 % m;", "    for (int i = 0; i < n; i++) { r = r * x % m; mults++; }", "    return r;", "}"]
    : [
      `${st}int pw(int x, int n, int m) {`,
      "    if (n == 0) return 1 % m;",
      mut === "halfTwice" ? "    int r = pw(x, n / 2, m) * pw(x, n / 2, m) % m;" : "    int h = pw(x, n / 2, m);",
      ...(mut === "halfTwice" ? [] : ["    int r = h * h % m;"]),
      "    mults++;",
      ...(mut === "oddDrop" ? [] : [`    if (${odd}) { r = r * x % m; mults++; }`]),
      "    return r;",
      "}",
    ];
  if (lang === "java") {
    return JAVA_MAIN(
      [`        int r = pw(${x}, ${n}, ${m});`, "        System.out.println(r + \" \" + mults);"].join("\n"),
      ["    static int mults = 0;", ...fn.map((s) => "    " + s)].join("\n"),
    );
  }
  const head = ["int mults = 0;", ...fn].join("\n");
  const body = [`    int r = pw(${x}, ${n}, ${m});`, lang === "c" ? '    printf("%d %d\\n", r, mults);' : '    std::cout << r << " " << mults << std::endl;'].join("\n");
  return lang === "c" ? C_MAIN(body, head) : CPP_MAIN(body, head);
}

function python(x: number, n: number, m: number, mut: Mut): string {
  const odd = mut === "evenExtra" ? "n % 2 == 0" : "n % 2 == 1";
  const fn = mut === "naive"
    ? ["def pw(x, n, m):", "    global mults", "    r = 1 % m", "    for _ in range(n):", "        r = r * x % m", "        mults += 1", "    return r"]
    : [
      "def pw(x, n, m):",
      "    global mults",
      "    if n == 0:",
      "        return 1 % m",
      mut === "halfTwice" ? "    r = pw(x, n // 2, m) * pw(x, n // 2, m) % m" : "    h = pw(x, n // 2, m)",
      ...(mut === "halfTwice" ? [] : ["    r = h * h % m"]),
      "    mults += 1",
      ...(mut === "oddDrop" ? [] : [`    if ${odd}:`, "        r = r * x % m", "        mults += 1"]),
      "    return r",
    ];
  return ["mults = 0", ...fn, `r = pw(${x}, ${n}, ${m})`, "print(r, mults)"].join("\n");
}

function program(lang: Lang, x: number, n: number, m: number, mut: Mut): string {
  return lang === "python" ? python(x, n, m, mut) : cLike(lang, x, n, m, mut);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-fast-modpow",
  version: "1",
  nodeIds: ["algo.dc.power"],
  type: "output",
  subconcepts: ["fast-power-recursive", "modular-power", "power-multiplication-count"],
  languages: LANGS,
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 6174);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const x = r.int(2, 9);
    const n = { easy: r.int(5, 9), medium: r.int(10, 16), hard: r.int(17, 31), exam_plus: r.int(32, 63) }[difficulty];
    const m = [7, 11, 13, 17, 19, 23, 97, 101, 1000][r.int(0, 8)];
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, x, n, m, null);
      lineTags[l] = tagLines(code[l]!, [["pw(x, n / 2, m)", "fast-power-recursive"], ["pw(x, n // 2, m)", "fast-power-recursive"], ["% m", "modular-power"], ["mults", "power-multiplication-count"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, x, n, m, mm)]));
    return {
      params: { x, n, m },
      stem: `pw(${x}, ${n}, ${m}) computes ${x}^${n} mod ${m} by squaring the half power, multiplying by x once more when n is odd; every multiplication is counted. What is printed (result, then count)?`,
      difficulty,
      watchedVars: ["n", "r", "mults"],
      code,
      lineTags,
      mutations: [
        { tag: "power-half-twice", whyWrong: "This output computes pw(x, n/2) twice per call. The result is the same, but the work grows to about n multiplications instead of about 2·log₂n.", code: mut("halfTwice") },
        { tag: "power-odd-case-wrong", whyWrong: "This output forgets the extra factor x when n is odd, so every odd step loses a factor and the result is wrong.", code: mut("oddDrop") },
        { tag: "power-odd-case-wrong", whyWrong: "This output multiplies by the extra x when n is EVEN. The extra factor belongs to odd n, where n/2 rounds down.", code: mut("evenExtra") },
        { tag: "power-count-linear", whyWrong: `This output multiplies x in a loop ${n} times. Fast exponentiation needs one squaring per halving plus one extra per odd step — about log₂n levels.`, code: mut("naive") },
      ],
      explain: (answer) => `Each call halves n: one multiplication for the square, one more when n is odd, so the count is (number of halvings) + (number of 1-bits in ${n}). Output: ${answer}`,
    };
  },
};
