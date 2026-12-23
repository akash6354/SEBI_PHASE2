/**
 * Output questions on which runtime error each operation raises (Java, Python). The program runs several
 * operations, each inside its own try/catch, and prints the exception's class name or "ok" with the value.
 * Operations: an index one past the end, a length of null/None, integer division by zero, floating division by
 * zero (Java gives Infinity; Python raises), a missing map key (Java's get returns null; Python's [] raises),
 * and parsing a non-numeric string. The answer comes from execution; wrong options print what each misreading
 * predicts: out-of-range reads giving a default, null length being 0, float division by zero throwing in Java
 * (or not raising in Python), and a missing key giving a default.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { MEDIUM_SEEDS, difficultyOf, javaProg, literal } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

const OPS = ["index", "nullLen", "intDiv", "floatDiv", "missingKey", "parse"] as const;
type Op = (typeof OPS)[number];
type P = { ops: Op[]; n: number; v: number; key: string; word: string };

const PY: Record<Op, (p: P) => string> = {
  index: (p) => `xs[${p.n}]`,
  nullLen: () => "len(nothing)",
  intDiv: (p) => `${p.v} // zero`,
  floatDiv: (p) => `${p.v} / 0.0`,
  missingKey: (p) => `ages["${p.key}"]`,
  parse: (p) => `int("${p.word}")`,
};
const JV: Record<Op, (p: P) => string> = {
  index: (p) => `String.valueOf(xs[${p.n}])`,
  nullLen: () => "String.valueOf(nothing.length())",
  intDiv: (p) => `String.valueOf(${p.v} / zero)`,
  floatDiv: (p) => `String.valueOf(${p.v} / 0.0)`,
  missingKey: (p) => `String.valueOf(ages.get("${p.key}"))`,
  parse: (p) => `String.valueOf(Integer.parseInt("${p.word}"))`,
};
// the true outcome per language
const TRUTH: Record<Op, Record<"java" | "python", string>> = {
  index: { java: "ArrayIndexOutOfBoundsException", python: "IndexError" },
  nullLen: { java: "NullPointerException", python: "TypeError" },
  intDiv: { java: "ArithmeticException", python: "ZeroDivisionError" },
  floatDiv: { java: "ok:Infinity", python: "ZeroDivisionError" },
  missingKey: { java: "ok:null", python: "KeyError" },
  parse: { java: "NumberFormatException", python: "ValueError" },
};

function program(lang: Lang, p: P): string {
  if (lang === "python") {
    return [
      `xs, nothing, zero = [${Array.from({ length: p.n }, (_, i) => i + 1).join(", ")}], None, 0`,
      'ages = {"ann": 30}',
      "out = []",
      ...p.ops.flatMap((o) => ["try:", `    out.append("ok:" + str(${PY[o](p)}))`, "except Exception as e:", "    out.append(type(e).__name__)"]),
      'print(" ".join(out))',
    ].join("\n");
  }
  return javaProg([
    `int[] xs = {${Array.from({ length: p.n }, (_, i) => i + 1).join(", ")}};`,
    "String nothing = null;",
    "int zero = 0;",
    'Map<String, Integer> ages = new HashMap<>(Map.of("ann", 30));',
    "List<String> out = new ArrayList<>();",
    ...p.ops.map((o) => `try { out.add("ok:" + ${JV[o](p)}); } catch (Exception e) { out.add(e.getClass().getSimpleName()); }`),
    'System.out.println(String.join(" ", out));',
  ], "", "import java.util.ArrayList;\nimport java.util.HashMap;\nimport java.util.List;\nimport java.util.Map;");
}

const LANGS: Lang[] = ["java", "python"];

export const template: Template = {
  id: "tpl-which-exception",
  version: "1",
  nodeIds: ["lang.errors.common-runtime"],
  type: "output",
  subconcepts: ["index-out-of-bounds", "null-none-dereference", "zero-division", "key-error"],
  languages: LANGS,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 3457);
    const difficulty = difficultyOf(seed);
    const k = { easy: 3, medium: 4, hard: 5, exam_plus: 5 }[difficulty];
    const others = r.shuffle<Op>(["intDiv", "missingKey", "parse"]).slice(0, k - 3);
    const all = r.shuffle<Op>(["index", "nullLen", "floatDiv", ...others]);
    const p: P = { ops: all, n: r.int(3, 6), v: r.int(2, 9), key: r.pick(["bob", "cy", "dee"]), word: r.pick(["12a", "x9", "seven", "3.5"]) };
    const code: Partial<Record<Lang, string>> = { java: program("java", p), python: program("python", p) };
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) lineTags[l] = tagLines(code[l]!, [[`xs[${p.n}]`, "index-out-of-bounds"], ["nothing", "null-none-dereference"], ["/ zero", "zero-division"], ["// zero", "zero-division"], ["ages", "key-error"]]);
    const line = (l: "java" | "python", over: Partial<Record<Op, string>>) => all.map((o) => over[o] ?? TRUTH[o][l]).join(" ");
    const per = (f: (l: "java" | "python") => string) => Object.fromEntries(LANGS.map((l) => [l, literal(l, f(l as "java" | "python"))]));
    return {
      params: p,
      stem: `xs holds ${p.n} numbers, nothing is null/None, zero is 0, and ages maps only "ann". Each of these runs in its own try/catch: ${all.map((o) => ({ index: `xs[${p.n}]`, nullLen: "the length of nothing", intDiv: `${p.v} / zero (integer)`, floatDiv: `${p.v} / 0.0`, missingKey: `looking up "${p.key}" in ages (get / [])`, parse: `parsing "${p.word}" as an int` })[o]).join(", ")}. For each, the program prints the exception class name, or ok: and the value. What is printed?`,
      difficulty,
      watchedVars: ["out"],
      code,
      lineTags,
      mutations: [
        { tag: "bounds-unchecked-assumed", whyWrong: `This output lets xs[${p.n}] quietly return a value. Index ${p.n} is one past the last element, so the access raises an index error.`, code: per((l) => line(l, { index: l === "java" ? "ok:0" : "ok:None" })) },
        { tag: "null-length-zero", whyWrong: "This output treats the length of null/None as 0. There is no object to ask, so Java throws NullPointerException and Python raises TypeError.", code: per((l) => line(l, { nullLen: "ok:0" })) },
        { tag: "float-div-zero-rule", whyWrong: "This output swaps the floating-point rules: Java's double division by 0.0 does not throw (it gives Infinity), while Python's float division by zero raises ZeroDivisionError.", code: per((l) => line(l, { floatDiv: l === "java" ? "ArithmeticException" : "ok:inf" })) },
        ...(all.includes("missingKey") ? [{ tag: "key-error-default", whyWrong: "This output swaps the missing-key rules: Java's Map.get returns null, while Python's d[key] raises KeyError (only d.get gives a default).", code: per((l) => line(l, { missingKey: l === "java" ? "NullPointerException" : "ok:None" })) }] : []),
      ],
      explain: (answer, lang) => `${lang === "java" ? "Java: out-of-range index → ArrayIndexOutOfBoundsException; null.length() → NullPointerException; int / 0 → ArithmeticException, but double / 0.0 = Infinity; Map.get of a missing key → null; bad Integer.parseInt → NumberFormatException." : "Python: xs[len] → IndexError; len(None) → TypeError; // 0 and / 0.0 → ZeroDivisionError; d[missing] → KeyError; int('...') → ValueError."} Output: ${answer}`,
    };
  },
};
