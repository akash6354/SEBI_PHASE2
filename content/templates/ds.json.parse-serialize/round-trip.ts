/**
 * Trace questions on a JSON round trip in Python: a dict holding a tuple, a whole float, True, None and an int key
 * is dumped and loaded back. The program prints how True and None are written, what the tuple becomes, the float,
 * whether the int key became a string, and whether the loaded value equals the original. Wrong options are
 * executed mutations: no round trip at all (types assumed to survive), the whole float loaded as an int, and
 * str() used instead of json.dumps.
 */
import { programTemplate } from "@/lib/templates/kit";

type P = { k: number; x: number; a: string; b: string; id: number };

function program(_lang: string, p: P, mut: string | null): string {
  const dump = mut === "pyRepr" ? "str" : "json.dumps";
  return [
    "import json",
    "",
    `data = {"id": ${p.id}, "tags": ("${p.a}", "${p.b}"), "ok": True, "none": None, "ratio": ${p.x}.0, ${p.k}: "${p.a}"}`,
    mut === "noRoundTrip" ? "back = dict(data)" : "back = json.loads(json.dumps(data))",
    ...(mut === "floatAsInt" ? ['back["ratio"] = int(back["ratio"])'] : []),
    `print(${dump}(data["ok"]), ${dump}(data["none"]), type(back["tags"]).__name__, back["ratio"], "${p.k}" in back, back == data)`,
  ].join("\n");
}

export const template = programTemplate<P>({
  id: "tpl-json-round-trip",
  nodeIds: ["ds.json.parse-serialize"],
  type: "trace",
  subconcepts: ["json-loads-dumps", "json-type-mapping"],
  languages: ["python"],
  salt: 8231,
  build(r) {
    const letters = ["a", "b", "c", "x", "y", "z"];
    const a = r.pick(letters);
    const b = r.pick(letters.filter((l) => l !== a));
    return { k: r.int(1, 9), x: r.int(2, 20), a, b, id: r.int(10, 99) };
  },
  program,
  stem: (p) => `A dict with a tuple, a whole float (${p.x}.0), True, None and an int key ${p.k} is passed through json.dumps and json.loads. The program prints how True and None are written as JSON, the type the tuple comes back as, the float, whether the key "${p.k}" (a string) exists, and whether the loaded dict equals the original. What is printed?`,
  watchedVars: ["data", "back"],
  lineTags: [["json.loads(json.dumps(data))", "json-loads-dumps"], ['type(back["tags"])', "json-type-mapping"]],
  mutations: () => [
    { mut: "noRoundTrip", tag: "json-roundtrip-exact", whyWrong: "This output assumes every Python type survives. JSON has no tuples and only string keys: the tuple comes back as a list and the key as a string, so the dicts differ." },
    { mut: "floatAsInt", tag: "json-number-types", whyWrong: "This output loads the whole float as an int. A number written with a decimal point (like 3.0) loads back as a float." },
    { mut: "pyRepr", tag: "json-dumps-python-repr", whyWrong: "This output writes True and None as Python does. json.dumps writes them as JSON true and null." },
  ],
  explain: (_p, answer) => `json.dumps writes True/None as true/null, tuples as arrays and every key as a string; json.loads gives back a list, string keys and a float for x.0, so the result no longer equals the original. Output: ${answer}`,
});
