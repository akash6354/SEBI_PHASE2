/**
 * Output questions on exception flow (Java, Python). For each value, step() logs "s", throws when the value is
 * negative, and otherwise logs "e"; the caller logs "c" in the handler, "f" in finally and "n" after the try.
 * Python also has an else clause that logs "x" only when nothing was raised. A second line prints g(), whose
 * finally block returns a different value from the try block. Wrong options are executed mutations: the rest of
 * the try block run after a throw, finally skipped on the exception path, the loop stopped by a caught
 * exception, Python's else run every time, the finally return ignored.
 */
import { prng, tagLines, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "continuesTry" | "finallySkipped" | "stopsAll" | "elseAlways" | "finallyReturnIgnored";

function java(vals: number[], A: number, B: number, mut: Mut): string {
  const step = mut === "continuesTry"
    ? ['        say("s");', '        say("e");', "        if (v < 0) throw new IllegalArgumentException();"]
    : ['        say("s");', "        if (v < 0) throw new IllegalArgumentException();", '        say("e");'];
  return JAVA_MAIN(
    [
      `        for (int v : new int[]{${vals.join(", ")}}) {`,
      "            try {",
      "                step(v);",
      ...(mut === "finallySkipped" ? ['                say("f");'] : []),
      "            } catch (IllegalArgumentException ex) {",
      '                say("c");',
      ...(mut === "stopsAll" ? ["                break;"] : []),
      ...(mut === "finallySkipped" ? [] : ["            } finally {", '                say("f");']),
      "            }",
      '            say("n");',
      "        }",
      "        System.out.println();",
      `        System.out.println(g());`,
    ].join("\n"),
    [
      '    static String sep = "";',
      '    static void say(String t) { System.out.print(sep + t); sep = " "; }',
      "    static void step(int v) {",
      ...step,
      "    }",
      mut === "finallyReturnIgnored"
        ? `    static int g() { return ${A}; }`
        : `    @SuppressWarnings("finally") static int g() { try { return ${A}; } finally { return ${B}; } }`,
    ].join("\n"),
  );
}

function python(vals: number[], A: number, B: number, mut: Mut): string {
  return [
    "log = []",
    "def step(v):",
    '    log.append("s")',
    ...(mut === "continuesTry" ? ['    log.append("e")', "    if v < 0:", "        raise ValueError(v)"] : ["    if v < 0:", "        raise ValueError(v)", '    log.append("e")']),
    `for v in [${vals.join(", ")}]:`,
    "    try:",
    "        step(v)",
    ...(mut === "finallySkipped" ? ['        log.append("f")'] : []),
    "    except ValueError:",
    '        log.append("c")',
    ...(mut === "stopsAll" ? ["        break"] : []),
    ...(mut === "elseAlways" ? [] : ["    else:", '        log.append("x")']),
    ...(mut === "finallySkipped" ? [] : ["    finally:", '        log.append("f")']),
    ...(mut === "elseAlways" ? ['    log.append("x")'] : []),
    '    log.append("n")',
    'print(" ".join(log))',
    "def g():",
    ...(mut === "finallyReturnIgnored" ? [`    return ${A}`] : ["    try:", `        return ${A}`, "    finally:", `        return ${B}`]),
    "print(g())",
  ].join("\n");
}

const LANGS: Lang[] = ["java", "python"];

export const template: Template = {
  id: "tpl-try-flow",
  version: "1",
  nodeIds: ["lang.errors.exception-flow"],
  type: "output",
  subconcepts: ["try-catch-order", "finally-always-runs", "finally-overrides-return", "exception-propagation", "python-else-clause"],
  languages: LANGS,
  seeds: 60,
  generate(seed) {
    const r = prng(seed + 1212);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const k = { easy: 2, medium: 3, hard: 3, exam_plus: 4 }[difficulty];
    const vals = Array.from({ length: k }, () => (r.chance(0.5) ? -r.int(1, 9) : r.int(1, 9)));
    if (!vals.some((v) => v < 0) || !vals.some((v) => v > 0)) return null;
    if (vals.findIndex((v) => v < 0) === k - 1) return null; // a value must follow the first failure
    const A = r.int(1, 9), B = r.int(10, 19);
    const code: Partial<Record<Lang, string>> = { java: java(vals, A, B, null), python: python(vals, A, B, null) };
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) lineTags[l] = tagLines(code[l]!, [["throw", "exception-propagation"], ["raise", "exception-propagation"], ["finally", "finally-always-runs"], ["catch", "try-catch-order"], ["except", "try-catch-order"], ["else:", "python-else-clause"]]);
    const mut = (mm: Mut) => ({ java: java(vals, A, B, mm), python: python(vals, A, B, mm) });
    return {
      params: { vals, A, B },
      stem: `For v in ${vals.join(", ")}: step(v) logs s, throws if v < 0, else logs e; the handler logs c, finally logs f, then n is logged after the try (Python's else logs x when nothing was raised). g() returns ${A} in try and ${B} in finally. What is printed?`,
      difficulty,
      watchedVars: ["v"],
      code,
      lineTags,
      mutations: [
        { tag: "exception-continues-try", whyWrong: "This output still logs e after a throw. Once an exception is thrown, the rest of the try block (and of step) is skipped.", code: mut("continuesTry") },
        { tag: "finally-skipped", whyWrong: "This output skips finally when the exception is caught. finally runs on every path out of the try — normal, caught or propagating.", code: mut("finallySkipped") },
        { tag: "exception-stops-all", whyWrong: "This output stops the loop after the first caught exception. A handled exception lets execution continue after the try statement.", code: mut("stopsAll") },
        { tag: "else-misread", whyWrong: "Python: this output runs the else clause every time. else runs only when the try block raised nothing.", code: mut("elseAlways") },
        { tag: "finally-return-ignored", whyWrong: `This output returns ${A} from g(). A return in finally replaces the try block's return value, so g() returns ${B}.`, code: mut("finallyReturnIgnored") },
      ],
      explain: (answer) => `A throw skips the rest of the try; the handler runs, then finally (finally runs on every path), then the code after the try. Python's else runs only when nothing was raised. A return in finally overrides the try's return. Output:\n${answer}`,
    };
  },
};
