/**
 * Output questions on switch fall-through. For each value in a list, a switch with cases 1, 2, 3 and a default
 * (placed in the middle or at the end) records letters; some cases have no break, so control falls into the
 * next label. Python uses match/case, which never falls through and needs case _ last. Wrong options are
 * executed mutations: a break everywhere, default moved to the end, default assumed to run every time, and —
 * for Python — C-style fall-through.
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Case = { label: number | "default"; letter: string; brk: boolean };
type Mut = null | "allBreak" | "defaultLast" | "defaultAlways" | "pyFall" | "pyNoDefault";

function arrange(cases: Case[], mut: Mut): Case[] {
  let cs = cases.map((c) => ({ ...c }));
  if (mut === "allBreak") cs = cs.map((c) => ({ ...c, brk: true }));
  if (mut === "defaultLast") cs = [...cs.filter((c) => c.label !== "default"), ...cs.filter((c) => c.label === "default")];
  return cs;
}

function cLike(lang: Lang, cases: Case[], vals: number[], mut: Mut): string {
  const ind = lang === "java" ? "        " : "    ";
  const say = (l: string) => (lang === "c" ? `printf("%s${l}", sep); sep = " ";` : lang === "cpp" ? `std::cout << sep << "${l}"; sep = " ";` : `System.out.print(sep + "${l}"); sep = " ";`);
  const cs = arrange(cases, mut);
  const lines = [
    lang === "java" ? 'String sep = "";' : 'const char *sep = "";',
    lang === "java" ? `for (int v : new int[]{${vals.join(", ")}}) {` : `int vals[] = {${vals.join(", ")}};`,
    ...(lang === "java" ? [] : [`for (int i = 0; i < ${vals.length}; i++) {`, "    int v = vals[i];"]),
    "    switch (v) {",
    ...cs.flatMap((c, i) => {
      const head = c.label === "default" ? "default:" : `case ${c.label}:`;
      const last = i === cs.length - 1;
      const tail = last ? "" : c.brk ? " break;" : lang === "java" ? "" : " /* fall through */";
      return [`        ${head} ${say(c.letter)}${tail}`];
    }),
    "    }",
    ...(mut === "defaultAlways" ? [`    ${say("D")}`] : []),
    "}",
    lang === "c" ? 'printf("\\n");' : lang === "cpp" ? "std::cout << std::endl;" : "System.out.println();",
  ];
  const body = lines.map((l) => ind + l).join("\n");
  return lang === "c" ? C_MAIN(body) : lang === "cpp" ? CPP_MAIN(body) : JAVA_MAIN(body);
}

function python(cases: Case[], vals: number[], mut: Mut): string {
  if (mut === "pyFall") {
    // C-style semantics, written out explicitly
    const labels = cases.filter((c) => c.label !== "default").map((c) => c.label);
    return [
      "out = []",
      `for v in [${vals.join(", ")}]:`,
      "    go = done = False",
      ...cases.flatMap((c) => [
        `    if not done and (go or ${c.label === "default" ? `v not in (${labels.join(", ")})` : `v == ${c.label}`}):`,
        `        out.append("${c.letter}")`,
        "        go = True",
        ...(c.brk ? ["        done = True"] : []),
      ]),
      'print(" ".join(out))',
    ].join("\n");
  }
  const real = cases.filter((c) => c.label !== "default");
  const def = cases.find((c) => c.label === "default")!;
  return [
    "out = []",
    `for v in [${vals.join(", ")}]:`,
    "    match v:",
    ...real.flatMap((c) => [`        case ${c.label}:`, `            out.append("${c.letter}")`]),
    ...(mut === "pyNoDefault" ? [] : ["        case _:", `            out.append("${def.letter}")`]),
    ...(mut === "defaultAlways" ? ['    out.append("D")'] : []),
    'print(" ".join(out))',
  ].join("\n");
}

function program(lang: Lang, cases: Case[], vals: number[], mut: Mut): string {
  return lang === "python" ? python(cases, vals, mut) : cLike(lang, cases, vals, mut);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-switch-fallthrough",
  version: "1",
  nodeIds: ["lang.control.switch"],
  type: "output",
  subconcepts: ["switch-fallthrough", "switch-default-position", "python-match"],
  languages: LANGS,
  seeds: 100,
  generate(seed) {
    const r = prng(seed + 3579);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const base: Case[] = [{ label: 1, letter: "A", brk: true }, { label: 2, letter: "B", brk: true }, { label: 3, letter: "C", brk: true }];
    const defPos = difficulty === "easy" ? 3 : r.int(1, 3);
    const cases: Case[] = [...base.slice(0, defPos), { label: "default", letter: "D", brk: true }, ...base.slice(defPos)];
    // remove breaks: one at easy/medium, two at hard levels (never on the last label)
    const nMissing = difficulty === "easy" || difficulty === "medium" ? 1 : 2;
    for (const i of r.shuffle([0, 1, 2]).slice(0, nMissing)) cases[i].brk = false;
    const vals = r.shuffle([1, 2, 3, r.int(4, 9)]).slice(0, difficulty === "easy" ? 3 : 4);
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, cases, vals, null);
      lineTags[l] = tagLines(code[l]!, [["break;", "switch-fallthrough"], ["default:", "switch-default-position"], ["match v", "python-match"], ["case _", "python-match"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, cases, vals, mm)]));
    return {
      params: { cases, vals },
      stem: `For each v in ${vals.join(", ")}, a switch records a letter per label it executes (case 1 → A, 2 → B, 3 → C, default → D; label order ${cases.map((c) => (c.label === "default" ? "default" : c.label)).join(", ")}; labels without break fall through). Python uses match/case. What is printed?`,
      difficulty,
      watchedVars: ["v"],
      code,
      lineTags,
      mutations: [
        { tag: "missing-break-switch", whyWrong: "This output runs only the matching label. A label without break falls through into the following labels until a break or the end of the switch.", code: mut("allBreak") },
        { tag: "switch-default-last", whyWrong: "This output treats default as if it came last. default is chosen only when no case matches, but where it sits matters for fall-through: control falls from the labels before it into it, and from it into the labels after it.", code: mut("defaultLast") },
        { tag: "switch-default-last", whyWrong: "This output runs default for every value. default runs only when no case label matches (or when control falls into it).", code: mut("defaultAlways") },
        { tag: "python-match-fallthrough", whyWrong: "Python: this output falls through like C. A match statement runs exactly one case block — the first pattern that matches — and never continues into the next.", code: mut("pyFall") },
        { tag: "match-wildcard-misread", whyWrong: "Python: this output records nothing for a value that matches no case. case _ is the wildcard: it matches anything not matched earlier, like default.", code: mut("pyNoDefault") },
      ],
      explain: (answer) => "The switch jumps to the matching label (or default if none matches) and keeps executing labels in order until a break. Python's match runs only the first matching case. Output: " + answer,
    };
  },
};
