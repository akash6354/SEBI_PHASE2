/**
 * Output questions on valid JSON syntax: Python's json.loads is applied to several candidate texts and the
 * program prints "ok" or "bad" for each. Each instance contains one text with single-quoted strings, one with a
 * trailing comma, one with an unquoted key, one with Python literals (True/None), and two valid texts, shuffled.
 * (Python-only: Java SE has no built-in JSON parser.)
 * Wrong options are executed mutations: a parser that accepts single quotes, one that accepts trailing commas,
 * one that accepts unquoted keys, and one that accepts Python's True/False/None — each implemented by
 * pre-processing the text, so exactly one "bad" line flips to "ok".
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "singleQuotes" | "trailingComma" | "unquotedKey" | "pythonLiteral";

const FIX: Record<Exclude<Mut, null>, string> = {
  singleQuotes: `    s = s.replace("'", '"')`,
  trailingComma: `    s = re.sub(r",\\s*([}\\]])", r"\\1", s)`,
  unquotedKey: `    s = re.sub(r"([{,]\\s*)([A-Za-z_]\\w*)\\s*:", r'\\1"\\2":', s)`,
  pythonLiteral: `    s = s.replace("True", "true").replace("False", "false").replace("None", "null")`,
};

function program(texts: string[], mut: Mut): string {
  const lit = texts.map((t) => "    " + JSON.stringify(t) + ",").join("\n");
  return [
    "import json",
    ...(mut === "trailingComma" || mut === "unquotedKey" ? ["import re"] : []),
    "texts = [",
    lit,
    "]",
    "for i, s in enumerate(texts, 1):",
    ...(mut ? [FIX[mut]] : []),
    "    try:",
    "        json.loads(s)",
    '        print(i, "ok")',
    "    except json.JSONDecodeError:",
    '        print(i, "bad")',
  ].join("\n");
}

const LANGS: Lang[] = ["python"];
const KEYS = ["sym", "qty", "price", "side", "id", "city"];
const SYMS = ["INFY", "TCS", "SBIN", "ITC", "HDFC", "WIPRO"];

export const template: Template = {
  id: "tpl-json-valid",
  version: "1",
  nodeIds: ["ds.json.structure"],
  type: "output",
  subconcepts: ["json-valid-syntax", "json-vs-python-literals", "json-objects-arrays"],
  languages: LANGS,
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 3737);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const [k1, k2, k3] = r.shuffle(KEYS).slice(0, 3);
    const sym = r.pick(SYMS), q = r.int(1, 99);
    const valid1 = `{"${k1}": "${sym}", "${k2}": ${q}}`;
    const valid2 = difficulty === "easy" ? `[1, 2, 3]` : `{"${k1}": [${q}, ${q + 1}], "${k3}": null, "ok": true}`;
    const single = `{'${k1}': '${sym}'}`;
    const trailing = r.int(0, 1) ? `[${q}, ${q + 2},]` : `{"${k1}": ${q},}`;
    const unquoted = `{${k2}: ${q}}`;
    const pyLit = r.int(0, 1) ? `{"${k3}": True}` : `{"${k3}": None}`;
    const texts = r.shuffle([valid1, valid2, single, trailing, unquoted, pyLit]);
    const code = { python: program(texts, null) };
    const lineTags = { python: tagLines(code.python, [["json.loads(s)", "json-valid-syntax"], ["JSONDecodeError", "json-valid-syntax"]]) };
    const mut = (mm: Mut) => ({ python: program(texts, mm) });
    return {
      params: { texts },
      stem: `json.loads is tried on each of these texts in order: ${texts.map((t, i) => `(${i + 1}) ${t}`).join("  ")}. The program prints the number and "ok" if it parses, "bad" if JSONDecodeError is raised. What is printed?`,
      difficulty,
      watchedVars: ["s"],
      code,
      lineTags,
      mutations: [
        { tag: "json-single-quotes", whyWrong: `This output accepts ${single}. JSON strings and keys must use double quotes, so single quotes are a syntax error.`, code: mut("singleQuotes") },
        { tag: "json-trailing-comma", whyWrong: `This output accepts ${trailing}. JSON does not allow a comma after the last element or member.`, code: mut("trailingComma") },
        { tag: "json-unquoted-key", whyWrong: `This output accepts ${unquoted}. Every key in a JSON object must be a double-quoted string.`, code: mut("unquotedKey") },
        { tag: "json-python-literal", whyWrong: `This output accepts ${pyLit}. JSON spells these values true, false and null in lower case; True and None are Python, not JSON.`, code: mut("pythonLiteral") },
      ],
      explain: (answer) => "Valid JSON needs double-quoted strings and keys, no trailing commas, and the literals true, false and null. Output:\n" + answer,
    };
  },
};
