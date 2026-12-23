/**
 * Output questions (Java, Python) on finally and return. f(x) appends "t" in try and returns x * 2 there; when x
 * is negative it raises first and the handler appends "c" and returns -1; finally always appends "f", and for
 * x == 0 the finally block itself RETURNS 99, overriding whatever try/except was returning. Python's else (runs
 * only when try raised nothing) appends "e" — but a return inside try skips it. Wrong options print what each
 * misreading predicts: finally skipped after a return, the finally return ignored, and (Python) else run after
 * a return in try.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { MEDIUM_SEEDS, difficultyOf, javaProg, literal } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type P = { xs: number[] };

function program(lang: Lang, p: P): string {
  if (lang === "python") {
    return [
      "log = []",
      "def f(x):",
      "    try:",
      '        log.append("t")',
      "        if x < 0:",
      '            raise ValueError("neg")',
      "        return x * 2",
      "    except ValueError:",
      '        log.append("c")',
      "        return -1",
      "    else:",
      '        log.append("e")',
      "    finally:",
      '        log.append("f")',
      "        if x == 0:",
      "            return 99",
      `res = [f(x) for x in [${p.xs.join(", ")}]]`,
      'print(" ".join(map(str, res)), "".join(log))',
    ].join("\n");
  }
  const extra = [
    "    static StringBuilder log = new StringBuilder();",
    "    @SuppressWarnings(\"finally\")",
    "    static int f(int x) {",
    "        try {",
    '            log.append("t");',
    '            if (x < 0) throw new IllegalArgumentException("neg");',
    "            return x * 2;",
    "        } catch (IllegalArgumentException e) {",
    '            log.append("c");',
    "            return -1;",
    "        } finally {",
    '            log.append("f");',
    "            if (x == 0) return 99;",
    "        }",
    "    }",
  ].join("\n");
  return javaProg([
    "StringBuilder res = new StringBuilder();",
    `for (int x : new int[] {${p.xs.join(", ")}}) res.append(res.length() > 0 ? " " : "").append(f(x));`,
    'System.out.println(res + " " + log);',
  ], extra);
}

const LANGS: Lang[] = ["java", "python"];

export const template: Template = {
  id: "tpl-finally-return",
  version: "1",
  nodeIds: ["lang.errors.exception-flow"],
  type: "output",
  subconcepts: ["finally-always-runs", "finally-overrides-return", "python-else-clause"],
  languages: LANGS,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 1277);
    const difficulty = difficultyOf(seed);
    const n = { easy: 2, medium: 3, hard: 3, exam_plus: 4 }[difficulty];
    const xs = r.shuffle([0, -r.int(1, 9), r.int(1, 9), r.int(10, 20), -r.int(10, 20)]).slice(0, n);
    if (!xs.includes(0)) xs[0] = 0;
    if (!xs.some((x) => x < 0)) xs[xs.length - 1] = -r.int(1, 9);
    const p: P = { xs };
    const code: Partial<Record<Lang, string>> = { java: program("java", p), python: program("python", p) };
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {
      java: tagLines(code.java!, [["finally {", "finally-always-runs"], ["if (x == 0) return 99", "finally-overrides-return"]]),
      python: tagLines(code.python!, [["finally:", "finally-always-runs"], ["return 99", "finally-overrides-return"], ["else:", "python-else-clause"]]),
    };
    const val = (x: number, overrideIgnored = false) => (x === 0 && !overrideIgnored ? 99 : x < 0 ? -1 : x * 2);
    const logOf = (x: number, opts: { noFinallyOnReturn?: boolean; elseAfterReturn?: boolean }) => (x < 0 ? "tc" : "t") + (opts.elseAfterReturn && x >= 0 ? "e" : "") + (opts.noFinallyOnReturn ? "" : "f");
    const out = (o: { noFinallyOnReturn?: boolean; elseAfterReturn?: boolean; overrideIgnored?: boolean }) => `${xs.map((x) => val(x, o.overrideIgnored || o.noFinallyOnReturn)).join(" ")} ${xs.map((x) => logOf(x, o)).join("")}`;
    const lit = (t: string, only?: Lang) => Object.fromEntries((only ? [only] : LANGS).map((l) => [l, literal(l, t)]));
    return {
      params: p,
      stem: `f(x) logs "t" in try and returns x * 2; a negative x raises, and the handler logs "c" and returns -1; finally logs "f" and, when x == 0, returns 99 (Python also has an else clause that logs "e"). The program prints f(x) for x in [${xs.join(", ")}] and then the log. What is printed?`,
      difficulty,
      watchedVars: ["log"],
      code,
      lineTags,
      mutations: [
        { tag: "finally-skipped", whyWrong: "This output skips finally once try or the handler has returned. finally runs on every way out of the try statement, including return.", code: lit(out({ noFinallyOnReturn: true })) },
        { tag: "finally-return-ignored", whyWrong: "This output keeps try's return value for x = 0. A return inside finally replaces the pending return value, so f(0) gives 99.", code: lit(out({ overrideIgnored: true })) },
        { tag: "else-misread", whyWrong: "Python: this output runs the else block after try returned. else runs only when the try block finishes normally without raising — a return leaves before it.", code: lit(out({ elseAfterReturn: true }), "python") },
        { tag: "exception-continues-try", whyWrong: "This output carries on with the try block after the throw, returning x * 2 and never reaching the handler. Once an exception is thrown, the rest of the try block is skipped and control jumps to the matching catch.", code: lit(`${xs.map((x) => (x === 0 ? 99 : x * 2)).join(" ")} ${xs.map(() => "tf").join("")}`, "java") },
      ],
      explain: (answer) => `try returns x * 2, a negative x goes to the handler (-1), and finally always runs — for x = 0 its own return 99 wins. Output: ${answer}`,
    };
  },
};
