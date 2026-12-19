/**
 * Output questions on Python json.dumps / json.loads (Java SE has no built-in JSON parser, which the lesson
 * teaches separately, so this template is Python-only):
 *   1. json.dumps keeps dict insertion order and maps True/False → true/false, None → null, tuple → list, and
 *      int keys → strings;
 *   2. sort_keys=True sorts the keys (applied to the round-tripped dict, whose keys are all strings — sorting
 *      mixed int and str keys would raise TypeError);
 *   3. a round trip is lossy here (tuple → list, int key → str key), so back == d is False;
 *   4. "2.0" loads as float and "2" as int.
 * Wrong options are executed mutations: dumps output assumed to look like Python's repr, keys assumed sorted by
 * default, the round trip assumed lossless, and JSON number types assumed to follow the value rather than the
 * literal form.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type P = { keys: string[]; ik: number; tup: number[]; flag: boolean; num: string };
type Mut = null | "pythonRepr" | "sortedDefault" | "lossless" | "numberTypes";

function program(p: P, mut: Mut): string {
  const pyFlag = p.flag ? "True" : "False";
  const entries = [`"${p.keys[0]}": (${p.tup.join(", ")})`, `${p.ik}: ${pyFlag}`, `"${p.keys[1]}": None`, `"${p.keys[2]}": ${p.num}`];
  return [
    "import json",
    `d = {${entries.join(", ")}}`,
    "back = json.loads(json.dumps(d))",
    mut === "pythonRepr" ? "print(str(d))" : mut === "sortedDefault" ? "print(json.dumps(back, sort_keys=True))" : "print(json.dumps(d))",
    "print(json.dumps(back, sort_keys=True))  # back has only string keys, so they can be sorted",
    mut === "lossless" ? "print(True)" : "print(back == d)",
    mut === "numberTypes"
      ? 'print(type(json.loads("2.0")).__name__.replace("float", "int"), type(json.loads("2")).__name__)'
      : 'print(type(json.loads("2.0")).__name__, type(json.loads("2")).__name__)',
  ].join("\n");
}

const LANGS: Lang[] = ["python"];
const WORDS = ["zone", "amount", "tag", "owner", "mode", "batch", "price", "kind"];

export const template: Template = {
  id: "tpl-json-dumps-loads",
  version: "1",
  nodeIds: ["ds.json.parse-serialize"],
  type: "output",
  subconcepts: ["json-loads-dumps", "json-type-mapping", "json-key-order"],
  languages: LANGS,
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 9191);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const keys = r.shuffle(WORDS).slice(0, 3);
    const ik = r.int(1, 9);
    // insertion order of the string keys plus the int key must differ from sorted order
    const insertion = [keys[0], String(ik), keys[1], keys[2]];
    if ([...insertion].sort().join() === insertion.join()) return null;
    const tup = Array.from({ length: difficulty === "easy" ? 2 : 3 }, () => r.int(1, 9));
    const p: P = { keys, ik, tup, flag: r.int(0, 1) === 1, num: r.pick(["2.5", "10", "0.75", "3"]) };
    const code = { python: program(p, null) };
    const lineTags = { python: tagLines(code.python, [["print(json.dumps(d))", "json-loads-dumps"], ["sort_keys=True", "json-key-order"], ["back == d", "json-type-mapping"], ["json.loads(\"2.0\")", "json-type-mapping"]]) };
    const mut = (mm: Mut) => ({ python: program(p, mm) });
    return {
      params: p,
      stem: "The Python program serialises a dict with json.dumps (with and without sort_keys), round-trips it through json.loads, and checks the types that json.loads returns for \"2.0\" and \"2\". What is printed?",
      difficulty,
      watchedVars: ["d", "back"],
      code,
      lineTags,
      mutations: [
        { tag: "json-dumps-python-repr", whyWrong: "Line 1 here looks like Python's own repr (single quotes, True, None, parentheses). json.dumps writes JSON: double quotes, true/false, null, [ ] for the tuple, and the int key as a string.", code: mut("pythonRepr") },
        { tag: "json-key-order-assumed", whyWrong: "Line 1 here has the keys sorted. json.dumps keeps the dict's insertion order unless sort_keys=True is passed.", code: mut("sortedDefault") },
        { tag: "json-roundtrip-exact", whyWrong: "Line 3 here says the round trip is exact. The tuple comes back as a list and the int key as a string, so back == d is False.", code: mut("lossless") },
        { tag: "json-number-types", whyWrong: "Line 4 here loads \"2.0\" as int. JSON numbers with a decimal point or exponent load as float, without them as int.", code: mut("numberTypes") },
      ],
      explain: (answer) => "json.dumps keeps insertion order, writes true/false/null, turns tuples into arrays and non-string keys into strings; sort_keys=True sorts keys; loading back gives lists and string keys, so the result differs from the original; \"2.0\" → float, \"2\" → int. Output:\n" + answer,
    };
  },
};
