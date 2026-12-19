/**
 * Output questions on recursively walking nested JSON: count the numbers, sum them, and compute the depth (one
 * level per object/array along the deepest path, numbers add 0). Python parses JSON text with json.loads; Java
 * walks the equivalent Map.of / List.of structure, as in the lesson. Count, sum and depth do not depend on map
 * iteration order, so Map.of's unspecified order cannot change the answer.
 * Wrong options are executed mutations (each checked to differ): arrays not walked (shallow walk), containers
 * counted as values, and depth counted from 1 at the leaves.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type J = number | J[] | { [k: string]: J };
type Mut = null | "shallow" | "countContainers" | "depthOff";

function sim(x: J, mut: Mut): [number, number] {
  if (typeof x === "number") return [1, x];
  if (Array.isArray(x) && mut === "shallow") return [0, 0];
  const kids = Array.isArray(x) ? x : Object.values(x);
  let c = mut === "countContainers" ? 1 : 0, s = 0;
  for (const k of kids) { const [a, b] = sim(k, mut); c += a; s += b; }
  return [c, s];
}
function depth(x: J, mut: Mut): number {
  if (typeof x === "number") return mut === "depthOff" ? 1 : 0;
  const kids = Array.isArray(x) ? x : Object.values(x);
  return 1 + Math.max(...kids.map((k) => depth(k, mut)));
}
const answer = (x: J, mut: Mut) => { const [c, s] = sim(x, mut); return `${c} ${s} ${depth(x, mut)}`; };

function toJava(x: J): string {
  if (typeof x === "number") return String(x);
  if (Array.isArray(x)) return `List.of(${x.map(toJava).join(", ")})`;
  return `Map.of(${Object.entries(x).map(([k, v]) => `"${k}", ${toJava(v)}`).join(", ")})`;
}

function java(x: J, mut: Mut): string {
  return [
    "import java.util.*;",
    "",
    "public class Main {",
    "    static int[] walk(Object x) {",
    "        Collection<?> kids;",
    "        if (x instanceof Map) kids = ((Map<?, ?>) x).values();",
    mut === "shallow" ? "        else if (x instanceof List) return new int[] {0, 0};" : "        else if (x instanceof List) kids = (List<?>) x;",
    "        else return new int[] {1, (Integer) x};",
    `        int[] r = {${mut === "countContainers" ? 1 : 0}, 0};`,
    "        for (Object k : kids) { int[] s = walk(k); r[0] += s[0]; r[1] += s[1]; }",
    "        return r;",
    "    }",
    "    static int depth(Object x) {",
    "        Collection<?> kids;",
    "        if (x instanceof Map) kids = ((Map<?, ?>) x).values();",
    "        else if (x instanceof List) kids = (List<?>) x;",
    `        else return ${mut === "depthOff" ? 1 : 0};`,
    "        int best = 0;",
    "        for (Object k : kids) best = Math.max(best, depth(k));",
    "        return 1 + best;",
    "    }",
    "    public static void main(String[] args) {",
    "        // the parsed JSON",
    `        Object data = ${toJava(x)};`,
    "        int[] r = walk(data);",
    '        System.out.println(r[0] + " " + r[1] + " " + depth(data));',
    "    }",
    "}",
  ].join("\n");
}

function python(x: J, mut: Mut): string {
  return [
    "import json",
    "",
    `data = json.loads('${JSON.stringify(x).replace(/,/g, ", ").replace(/":/g, '": ')}')`,
    "def walk(x):",
    "    if isinstance(x, dict):",
    "        kids = list(x.values())",
    "    elif isinstance(x, list):",
    mut === "shallow" ? "        return (0, 0)" : "        kids = x",
    "    else:",
    "        return (1, x)",
    `    c, s = ${mut === "countContainers" ? 1 : 0}, 0`,
    "    for k in kids:",
    "        a, b = walk(k)",
    "        c, s = c + a, s + b",
    "    return (c, s)",
    "def depth(x):",
    "    if isinstance(x, dict):",
    "        return 1 + max(depth(v) for v in x.values())",
    "    if isinstance(x, list):",
    "        return 1 + max(depth(v) for v in x)",
    `    return ${mut === "depthOff" ? 1 : 0}`,
    "c, s = walk(data)",
    "print(c, s, depth(data))",
  ].join("\n");
}

function program(lang: Lang, x: J, mut: Mut): string {
  return lang === "python" ? python(x, mut) : java(x, mut);
}

const LANGS: Lang[] = ["python", "java"];
const MUTS: Mut[] = ["shallow", "countContainers", "depthOff"];
const KEYS = ["a", "b", "c", "d"];

export const template: Template = {
  id: "tpl-json-walk",
  version: "1",
  nodeIds: ["ds.json.traverse"],
  type: "output",
  subconcepts: ["json-recursive-walk", "json-depth", "json-arrays-of-objects"],
  languages: LANGS,
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 7979);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const maxD = { easy: 2, medium: 3, hard: 3, exam_plus: 4 }[difficulty];
    const build = (d: number, forceDeep: boolean): J => {
      const n = r.int(2, 3);
      const deepAt = forceDeep ? r.int(0, n - 1) : -1;
      const kids: J[] = Array.from({ length: n }, (_, i) => (d > 1 && (i === deepAt || r.int(0, 2) === 0) ? build(d - 1, i === deepAt) : r.int(1, 20)));
      if (r.int(0, 1) === 0) return kids;
      return Object.fromEntries(kids.map((k, i) => [KEYS[i], k]));
    };
    const root: J = Object.fromEntries([["a", build(maxD - 1, true)], ["b", r.int(1, 20)], ...(difficulty === "easy" ? [] : [["c", build(1, false)]])]);
    const right = answer(root, null);
    const outs = new Set([right]);
    for (const m of MUTS) { const o = answer(root, m); if (o === right) return null; outs.add(o); }
    if (outs.size < 4) return null;
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, root, null);
      lineTags[l] = tagLines(code[l]!, [["walk(k)", "json-recursive-walk"], ["depth(", "json-depth"], ["isinstance(x, list)", "json-arrays-of-objects"], ["instanceof List", "json-arrays-of-objects"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, root, mm)]));
    return {
      params: { root },
      stem: `The parsed JSON ${JSON.stringify(root)} is walked recursively. The program prints the number of numeric values, their sum, and the depth (each object or array on the deepest path adds 1; a number adds 0). What is printed?`,
      difficulty,
      watchedVars: ["c", "s"],
      code,
      lineTags,
      mutations: [
        { tag: "json-shallow-walk", whyWrong: "This output skips everything inside arrays. The walk must recurse into arrays as well as objects to reach every number.", code: mut("shallow") },
        { tag: "json-sum-miscount", whyWrong: "This output counts each object and array as a value too. Only the numbers are counted; containers just hold them.", code: mut("countContainers") },
        { tag: "json-depth-off-by-one", whyWrong: "This output counts a number as depth 1. Depth counts the nested objects/arrays, so a bare number contributes 0.", code: mut("depthOff") },
      ],
      explain: (ans) => "Recurse into every object and array; each number adds 1 to the count and its value to the sum. Depth = 1 + the deepest child for each container, 0 for a number. Output: " + ans,
    };
  },
};
