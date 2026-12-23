/**
 * Output questions (Python) on which exception each operation raises: adding a str and an int (TypeError),
 * calling a method on None (AttributeError), int() of a non-numeric string (ValueError), a missing dict key
 * (KeyError), an index past the end (IndexError), and dict.get with a default (no error). Each runs in its own
 * try/except and the exception class name (or ok:value) is printed. Wrong options print what each misreading
 * predicts.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { MEDIUM_SEEDS, difficultyOf, literal } from "@/lib/templates/kit";

const OPS = {
  concat: { src: (v: number) => `"n" + ${v}`, truth: "TypeError", lenient: (v: number) => `ok:n${v}` },
  noneAttr: { src: () => "nothing.upper()", truth: "AttributeError", lenient: () => "ok:None" },
  parse: { src: (v: number) => `int("${v}x")`, truth: "ValueError", lenient: (v: number) => `ok:${v}` },
  key: { src: () => 'd["zz"]', truth: "KeyError", lenient: () => "ok:None" },
  index: { src: (v: number) => `xs[${v}]`, truth: "IndexError", lenient: () => "ok:None" },
  get: { src: () => 'd.get("zz", 0)', truth: "ok:0", lenient: () => "ok:0" },
} as const;
type Op = keyof typeof OPS;
type P = { ops: Op[]; v: number };

function program(p: P): string {
  return [
    `xs, d, nothing = [1, 2, 3], {"a": 1}, None`,
    "out = []",
    ...p.ops.flatMap((o) => ["try:", `    out.append("ok:" + str(${OPS[o].src(o === "index" ? 3 + (p.v % 3) : p.v)}))`, "except Exception as e:", "    out.append(type(e).__name__)"]),
    'print(" ".join(out))',
  ].join("\n");
}

export const template: Template = {
  id: "tpl-py-type-errors",
  version: "1",
  nodeIds: ["lang.errors.common-runtime"],
  type: "output",
  subconcepts: ["type-error-runtime", "null-none-dereference", "key-error", "index-out-of-bounds"],
  languages: ["python"],
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 4813);
    const difficulty = difficultyOf(seed);
    const ops = r.shuffle<Op>(["concat", "noneAttr", "parse", "key", "index", "get"]).slice(0, { easy: 4, medium: 4, hard: 5, exam_plus: 6 }[difficulty]);
    if (!ops.includes("concat")) ops[0] = "concat";
    if (!ops.includes("key")) ops[ops.length - 1] = "key";
    const p: P = { ops, v: r.int(2, 9) };
    const code = { python: program(p) };
    const lineTags = { python: tagLines(code.python, [['"n" +', "type-error-runtime"], ["nothing.", "null-none-dereference"], ['d["zz"]', "key-error"], ["xs[", "index-out-of-bounds"]]) };
    const line = (over: Partial<Record<Op, string>>) => ops.map((o) => over[o] ?? OPS[o].truth).join(" ");
    const lit = (t: string) => ({ python: literal("python", t) });
    const v = p.v;
    return {
      params: p,
      stem: `xs = [1, 2, 3], d = {"a": 1}, nothing = None. Each of ${ops.map((o) => OPS[o].src(o === "index" ? 3 + (v % 3) : v)).join(", ")} runs in its own try/except; the program prints the exception's class name, or ok: and the value. What is printed?`,
      difficulty,
      watchedVars: ["out"],
      code,
      lineTags,
      mutations: [
        { tag: "implicit-str-int", whyWrong: `This output lets "n" + ${v} produce "n${v}". Python never converts between str and int implicitly; + with a str and an int raises TypeError.`, code: lit(line({ concat: OPS.concat.lenient(v) })) },
        { tag: "key-error-default", whyWrong: "This output lets d[\"zz\"] give None. Indexing a dict with a missing key raises KeyError; only d.get(key, default) returns a default.", code: lit(line({ key: "ok:None", get: "KeyError" })) },
        { tag: "error-type-confused", whyWrong: "This output names the wrong exception classes: a bad conversion is a ValueError (right type, bad value), a wrong type for an operation is a TypeError, a missing attribute an AttributeError.", code: lit(line({ concat: "ValueError", parse: "TypeError", noneAttr: "TypeError" })) },
        { tag: "bounds-unchecked-assumed", whyWrong: "This output lets out-of-range access and attribute access on None quietly give None. Both raise (IndexError, AttributeError).", code: lit(line({ index: "ok:None", noneAttr: "ok:None" })) },
      ],
      explain: (answer) => `Python checks types at run time: str + int is a TypeError, int("…x") a ValueError, None has no methods (AttributeError), d[missing] is a KeyError, xs[3+] an IndexError; d.get returns its default. Output: ${answer}`,
    };
  },
};
