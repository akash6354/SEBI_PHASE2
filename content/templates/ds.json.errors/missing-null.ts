/**
 * Output questions on handling imperfect JSON records in Python (Java SE has no built-in JSON parser):
 *   a missing key and a key mapped to null are different ("price" not in r vs r["price"] is None);
 *   r.get("qty", 0) supplies a default only when the key is missing;
 *   a numeric string such as "5" stays a str after json.loads and must be converted with int(...).
 * The program prints the total quantity, the counts of missing and null prices, a .get with a default on an
 * absent key, and the type of the first record's qty.
 * Wrong options are executed mutations: null treated as missing, the .get default ignored (None printed), and
 * the numeric string assumed to load as an int.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Row = { id: number; qty?: number | string; price?: number | null };
type Mut = null | "nullIsMissing" | "getDefault" | "typeCoerced";

function program(rows: Row[], mut: Mut): string {
  const json = JSON.stringify(rows).replace(/,"/g, ', "').replace(/":/g, '": ').replace(/},\{/g, "}, {");
  return [
    "import json",
    `rows = json.loads('${json}')`,
    "total = missing = nulls = 0",
    "for r in rows:",
    ...(mut === "nullIsMissing"
      ? ["    if r.get(\"price\") is None:", "        missing += 1"]
      : ['    if "price" not in r:', "        missing += 1", '    elif r["price"] is None:', "        nulls += 1"]),
    '    total += int(r.get("qty", 0))',
    mut === "getDefault" ? 'disc = rows[0].get("disc")' : 'disc = rows[0].get("disc", "none")',
    mut === "typeCoerced" ? 'kind = type(int(rows[0]["qty"])).__name__' : 'kind = type(rows[0]["qty"]).__name__',
    "print(total, missing, nulls, disc, kind)",
  ].join("\n");
}

const LANGS: Lang[] = ["python"];

export const template: Template = {
  id: "tpl-json-missing-null",
  version: "1",
  nodeIds: ["ds.json.errors"],
  type: "output",
  subconcepts: ["json-missing-key", "json-type-mismatch", "json-get-default"],
  languages: LANGS,
  seeds: 160,
  generate(seed) {
    const r = prng(seed + 4848);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const n = { easy: 4, medium: 5, hard: 5, exam_plus: 6 }[difficulty];
    const rows: Row[] = Array.from({ length: n }, (_, i) => {
      const row: Row = { id: i + 1 };
      const qk = r.int(0, 2);
      if (qk === 0) row.qty = r.int(1, 9);
      else if (qk === 1) row.qty = String(r.int(1, 9));
      const pk = r.int(0, 2);
      if (pk === 0) row.price = 5 * r.int(2, 20);
      else if (pk === 1) row.price = null;
      return row;
    });
    rows[0].qty = String(r.int(1, 9)); // first record's qty is a numeric string
    const prices = rows.map((x) => ("price" in x ? (x.price === null ? "null" : "num") : "missing"));
    if (!prices.includes("null") || !prices.includes("missing")) return null;
    const code = { python: program(rows, null) };
    const lineTags = { python: tagLines(code.python, [['"price" not in r', "json-missing-key"], ['r["price"] is None', "json-missing-key"], ['get("qty", 0)', "json-get-default"], ['int(r.get', "json-type-mismatch"], ['get("disc", "none")', "json-get-default"]]) };
    const mut = (mm: Mut) => ({ python: program(rows, mm) });
    return {
      params: { rows },
      stem: `The JSON array ${JSON.stringify(rows)} is loaded with json.loads. The program totals int(qty) (0 when qty is missing), counts records with a missing price and with a null price, reads rows[0].get("disc", "none"), and prints the type of rows[0]["qty"]. What is printed?`,
      difficulty,
      watchedVars: ["total", "missing", "nulls"],
      code,
      lineTags,
      mutations: [
        { tag: "json-null-is-missing", whyWrong: 'This output counts null prices as missing. A key present with value null is different from an absent key: "price" in r is True for it.', code: mut("nullIsMissing") },
        { tag: "json-get-default-ignored", whyWrong: 'This output prints None for the absent "disc" key. .get returns the supplied default, "none", when the key is missing.', code: mut("getDefault") },
        { tag: "json-type-coerced", whyWrong: 'This output says rows[0]["qty"] is an int. A JSON string such as "5" loads as a Python str; it only becomes a number after int(...).', code: mut("typeCoerced") },
      ],
      explain: (answer) => 'A missing key and a null value are different; .get(key, default) returns the default only for a missing key; numeric strings stay str until converted. Output: ' + answer,
    };
  },
};
