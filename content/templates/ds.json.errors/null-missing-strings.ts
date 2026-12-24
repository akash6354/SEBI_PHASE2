/**
 * Output questions on safe access in parsed JSON: a key mapped to null versus a missing key with .get(key,
 * default), a membership test, and a numeric string that stays a string. Wrong options are executed mutations:
 * null treated as missing, the default ignored, and the numeric string coerced to a number.
 */
import { programTemplate } from "@/lib/templates/kit";

type P = { k1: string; k2: string; d: number; s: number; m: number };

function program(_lang: string, p: P, mut: string | null): string {
  const g1 = mut === "nullMissing" ? `(doc.get("${p.k1}") if doc.get("${p.k1}") is not None else ${p.d})` : `doc.get("${p.k1}", ${p.d})`;
  const g2 = mut === "defaultIgnored" ? `doc.get("${p.k2}")` : `doc.get("${p.k2}", ${p.d})`;
  const s = mut === "coerced" ? `int(doc["code"]) * ${p.m}` : `doc["code"] * ${p.m}`;
  return [
    "import json",
    "",
    `doc = json.loads('{"${p.k1}": null, "code": "${p.s}"}')`,
    `print(${g1}, ${g2}, "${p.k1}" in doc, ${s})`,
  ].join("\n");
}

export const template = programTemplate<P>({
  id: "tpl-json-null-missing",
  nodeIds: ["ds.json.errors"],
  type: "output",
  subconcepts: ["json-missing-key", "json-get-default", "json-type-mismatch"],
  languages: ["python"],
  salt: 5881,
  build(r) {
    const keys = r.shuffle(["phone", "email", "city", "note", "age"]);
    return { k1: keys[0], k2: keys[1], d: r.int(1, 9) * 10 + r.int(1, 9), s: r.int(2, 9), m: r.int(2, 3) };
  },
  program,
  stem: (p) => `doc = json.loads('{"${p.k1}": null, "code": "${p.s}"}'). The program prints doc.get("${p.k1}", ${p.d}), doc.get("${p.k2}", ${p.d}), "${p.k1}" in doc, and doc["code"] * ${p.m}. What is printed?`,
  watchedVars: ["doc"],
  lineTags: [[".get(", "json-get-default"], ['doc["code"]', "json-type-mismatch"]],
  mutations: (p) => [
    { mut: "nullMissing", tag: "json-null-is-missing", whyWrong: `This output treats null like a missing key. "${p.k1}" exists with value None, so get returns None, not the default.` },
    { mut: "defaultIgnored", tag: "json-get-default-ignored", whyWrong: `This output ignores the default. For the missing key "${p.k2}", get returns the supplied ${p.d}.` },
    { mut: "coerced", tag: "json-type-coerced", whyWrong: `This output treats "${p.s}" as a number. It is a JSON string, so * ${p.m} repeats the text.` },
  ],
  explain: (p, answer) => `null loads as None and the key exists, so get returns None; a missing key gives the default; "${p.s}" is a str, so * ${p.m} repeats it. Output: ${answer}`,
});
