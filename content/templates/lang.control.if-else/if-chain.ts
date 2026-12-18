/**
 * Output questions on if / else-if chains: for each value v, the first true condition decides the label
 * (v > a → A, else v > b → B, else v even → E, else O). Thresholds can overlap (a may be below b) and some values
 * sit exactly on a threshold. Wrong options are executed mutations: every true branch runs (separate ifs), the
 * conditions are checked from the bottom up (last match wins), > read as >=.
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "allRun" | "lastWins" | "geq";

function conds(a: number, b: number, mut: Mut, py: boolean): [string, string][] {
  const gt = mut === "geq" ? ">=" : ">";
  return [[`v ${gt} ${a}`, "A"], [`v ${gt} ${b}`, "B"], [py ? "v % 2 == 0" : "v % 2 == 0", "E"]];
}

function cLike(lang: Lang, vals: number[], a: number, b: number, mut: Mut): string {
  const ind = lang === "java" ? "        " : "    ";
  const say = (l: string) => (lang === "c" ? `printf("${l}");` : lang === "cpp" ? `std::cout << "${l}";` : `System.out.print("${l}");`);
  const sp = lang === "c" ? 'printf(" ");' : lang === "cpp" ? 'std::cout << " ";' : 'System.out.print(" ");';
  let cs = conds(a, b, mut, false);
  if (mut === "lastWins") cs = [...cs].reverse();
  const chain = mut === "allRun"
    ? [...cs.map(([c, l]) => `    if (${c}) ${say(l)}`), `    if (!(${cs.map(([c]) => `(${c})`).join(" || ")})) ${say("O")}`]
    : cs.map(([c, l], i) => `    ${i ? "else if" : "if"} (${c}) ${say(l)}`).concat([`    else ${say("O")}`]);
  const lines = [
    lang === "java" ? `int[] vals = {${vals.join(", ")}};` : `int vals[] = {${vals.join(", ")}};`,
    `for (int i = 0; i < ${vals.length}; i++) {`,
    "    int v = vals[i];",
    `    if (i > 0) ${sp}`,
    ...chain,
    "}",
    lang === "c" ? 'printf("\\n");' : lang === "cpp" ? "std::cout << std::endl;" : "System.out.println();",
  ];
  const body = lines.map((l) => ind + l).join("\n");
  return lang === "c" ? C_MAIN(body) : lang === "cpp" ? CPP_MAIN(body) : JAVA_MAIN(body);
}

function python(vals: number[], a: number, b: number, mut: Mut): string {
  let cs = conds(a, b, mut, true);
  if (mut === "lastWins") cs = [...cs].reverse();
  const chain = mut === "allRun"
    ? ["    s = ''", ...cs.flatMap(([c, l]) => [`    if ${c}:`, `        s += "${l}"`]), "    if not s:", '        s = "O"', "    out.append(s)"]
    : [...cs.flatMap(([c, l], i) => [`    ${i ? "elif" : "if"} ${c}:`, `        out.append("${l}")`]), "    else:", '        out.append("O")'];
  return [`out = []`, `for v in [${vals.join(", ")}]:`, ...chain, 'print(" ".join(out))'].join("\n");
}

function program(lang: Lang, vals: number[], a: number, b: number, mut: Mut): string {
  return lang === "python" ? python(vals, a, b, mut) : cLike(lang, vals, a, b, mut);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-if-chain",
  version: "1",
  nodeIds: ["lang.control.if-else"],
  type: "output",
  subconcepts: ["if-else-chain"],
  languages: LANGS,
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 5813);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    let a = r.int(40, 80), b = r.int(10, 50);
    if (difficulty === "hard" || difficulty === "exam_plus") [a, b] = r.chance(0.5) ? [b, a] : [a, b];
    if (a === b) return null;
    const pool = [a, b, a + r.int(1, 9), b + r.int(1, 9), r.int(1, 9), Math.max(a, b) + r.int(1, 20), Math.min(a, b) - r.int(1, 5)];
    const vals = r.shuffle(pool).slice(0, difficulty === "easy" ? 4 : 5);
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, vals, a, b, null);
      lineTags[l] = tagLines(code[l]!, [["else if", "if-else-chain"], ["elif", "if-else-chain"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, vals, a, b, mm)]));
    return {
      params: { vals, a, b },
      stem: `For each v in ${vals.join(", ")}: if v > ${a} print A, else if v > ${b} print B, else if v is even print E, else print O. What is printed?`,
      difficulty,
      watchedVars: ["v"],
      code,
      lineTags,
      mutations: [
        { tag: "if-chain-all-run", whyWrong: "This output runs every branch whose condition is true. In an if / else-if chain only the FIRST true condition's branch runs; the rest are skipped.", code: mut("allRun") },
        { tag: "if-chain-order", whyWrong: "This output checks the conditions from the bottom up. The chain is tested top to bottom, and the first true condition wins — order matters when conditions overlap.", code: mut("lastWins") },
        { tag: "comparison-boundary", whyWrong: "This output treats > as >=, so a value equal to a threshold takes that branch. v > t is false when v == t.", code: mut("geq") },
      ],
      explain: (answer) => "Test the conditions in order and stop at the first true one; a value equal to a threshold fails v > threshold. Output: " + answer,
    };
  },
};
