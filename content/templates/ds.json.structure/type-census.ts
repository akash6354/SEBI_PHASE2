/**
 * Compute questions on JSON types: a generated JSON document is parsed with json.loads and every value is
 * classified as object, array, string, number, boolean or null (the root included). The program prints the six
 * counts. Wrong options are executed mutations: booleans counted as numbers (bool is checked after int, and
 * True is an int in Python), the root container skipped, and null counted as a string.
 */
import { programTemplate, q } from "@/lib/templates/kit";

type J = null | boolean | number | string | J[] | { [k: string]: J };
type P = { text: string };

function gen(r: { int: (a: number, b: number) => number; pick: <T>(xs: readonly T[]) => T }, depth: number): J {
  const kind = depth <= 0 ? r.int(2, 5) : r.int(0, 5);
  if (kind === 0) {
    const o: { [k: string]: J } = {};
    const n = r.int(1, 3);
    for (let i = 0; i < n; i++) o[r.pick(["id", "name", "tags", "ok", "price", "meta", "note", "qty"]) + i] = gen(r, depth - 1);
    return o;
  }
  if (kind === 1) return Array.from({ length: r.int(1, 3) }, () => gen(r, depth - 1));
  if (kind === 2) return r.int(0, 1) ? r.int(1, 99) : r.int(1, 99) + 0.5;
  if (kind === 3) return r.pick(["a", "x1", "blue", "ok"]);
  if (kind === 4) return r.int(0, 1) === 1;
  return null;
}

function program(_lang: string, p: P, mut: string | null): string {
  const boolFirst = mut !== "boolAsNumber";
  const branches = boolFirst
    ? ["    elif isinstance(v, bool):", '        counts["boolean"] += 1', "    elif isinstance(v, (int, float)):", '        counts["number"] += 1']
    : ["    elif isinstance(v, (int, float)):", '        counts["number"] += 1', "    elif isinstance(v, bool):", '        counts["boolean"] += 1'];
  return [
    "import json",
    "",
    `doc = json.loads(${q(p.text)})`,
    'counts = {"object": 0, "array": 0, "string": 0, "number": 0, "boolean": 0, "null": 0}',
    "",
    "",
    "def walk(v, root=False):",
    ...(mut === "skipRoot" ? ["    if root:", "        for x in (v.values() if isinstance(v, dict) else v if isinstance(v, list) else []):", "            walk(x)", "        return"] : []),
    "    if isinstance(v, dict):",
    '        counts["object"] += 1',
    "        for x in v.values():",
    "            walk(x)",
    "    elif isinstance(v, list):",
    '        counts["array"] += 1',
    "        for x in v:",
    "            walk(x)",
    ...branches,
    ...(mut === "nullAsString" ? [] : ["    elif v is None:", '        counts["null"] += 1']),
    "    else:",
    '        counts["string"] += 1',
    "",
    "",
    "walk(doc, root=True)",
    'print(" ".join(k + "=" + str(n) for k, n in counts.items()))',
  ].join("\n");
}

export const template = programTemplate<P>({
  id: "tpl-json-type-census",
  nodeIds: ["ds.json.structure"],
  type: "compute",
  subconcepts: ["json-types", "json-nesting", "json-objects-arrays"],
  languages: ["python"],
  salt: 7019,
  build(r, difficulty) {
    const depth = { easy: 2, medium: 2, hard: 3, exam_plus: 3 }[difficulty];
    const root: J = { data: Array.from({ length: r.int(2, 3) }, () => gen(r, depth)), flag: r.int(0, 1) === 1, missing: null };
    const text = JSON.stringify(root);
    if (!/true|false/.test(text) || text.length > 220) return null;
    return { text };
  },
  program,
  stem: (p) => `The JSON text ${p.text} is parsed and every value (the outer object included) is classified by type. What does the program print?`,
  watchedVars: ["counts"],
  lineTags: [['isinstance(v, bool)', "json-types"], ["isinstance(v, dict)", "json-objects-arrays"], ["walk(x)", "json-nesting"]],
  mutations: () => [
    { mut: "boolAsNumber", tag: "json-type-invented", whyWrong: "This output counts true/false as numbers. JSON has a separate boolean type; in Python bool is a subclass of int, so it must be checked before int.", },
    { mut: "skipRoot", tag: "json-nesting-misread", whyWrong: "This output skips the outer object. The whole document is itself an object and counts once.", },
    { mut: "nullAsString", tag: "json-python-literal", whyWrong: "This output counts null as a string. JSON null loads as Python None, its own type.", },
  ],
  explain: (_p, answer) => `json.loads maps objects to dict, arrays to list, numbers to int/float, true/false to bool and null to None. Counting every value, the root included: ${answer}`,
});
