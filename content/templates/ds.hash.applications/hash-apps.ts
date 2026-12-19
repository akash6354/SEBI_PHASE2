/**
 * Output questions on classic hash-table applications over one array:
 *   first repeated element — scan with a set, report the first a[i] that was already seen;
 *   first unique element — count occurrences, then scan the ARRAY for the first count of 1;
 *   two-sum — scan j, look up target − a[j] among earlier elements, then record a[j] → j; print the first pair.
 * Wrong options are executed mutations (each checked to differ): the first value that has a duplicate anywhere,
 * the smallest unique value (iterating keys instead of the array), and inserting a[j] before looking up its
 * complement (so an element can pair with itself).
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type P = { a: number[]; t: number };
type Mut = null | "firstDup" | "keyOrder" | "selfPair";

function simulate(p: P, mut: Mut): string {
  const { a, t } = p;
  const cnt = new Map<number, number>();
  for (const x of a) cnt.set(x, (cnt.get(x) ?? 0) + 1);
  let rep = -1;
  if (mut === "firstDup") { for (const x of a) if (cnt.get(x)! > 1) { rep = x; break; } }
  else { const seen = new Set<number>(); for (const x of a) { if (seen.has(x)) { rep = x; break; } seen.add(x); } }
  let uq = -1;
  if (mut === "keyOrder") { for (let v = 0; v < 32; v++) if (cnt.get(v) === 1) { uq = v; break; } }
  else { for (const x of a) if (cnt.get(x) === 1) { uq = x; break; } }
  const pos = new Map<number, number>();
  let pi = -1, pj = -1;
  for (let j = 0; j < a.length; j++) {
    if (mut === "selfPair") pos.set(a[j], j);
    const c = t - a[j];
    if (pos.has(c)) { pi = pos.get(c)!; pj = j; break; }
    if (mut !== "selfPair") pos.set(a[j], j);
  }
  return `first_repeated=${rep} first_unique=${uq} pair=${pi},${pj}`;
}

function cFamily(lang: "c" | "cpp", p: P, mut: Mut): string {
  const n = p.a.length;
  const rep = mut === "firstDup"
    ? `    for (int i = 0; i < ${n}; i++) if (cnt[a[i]] > 1) { rep = a[i]; break; }`
    : `    for (int i = 0; i < ${n}; i++) { if (seen[a[i]]) { rep = a[i]; break; } seen[a[i]] = 1; }`;
  const uq = mut === "keyOrder"
    ? "    for (int v = 0; v < 32; v++) if (cnt[v] == 1) { uq = v; break; }"
    : `    for (int i = 0; i < ${n}; i++) if (cnt[a[i]] == 1) { uq = a[i]; break; }`;
  const pr = lang === "c"
    ? '    printf("first_repeated=%d first_unique=%d pair=%d,%d\\n", rep, uq, pi, pj);'
    : '    std::cout << "first_repeated=" << rep << " first_unique=" << uq << " pair=" << pi << "," << pj << std::endl;';
  return [
    lang === "c" ? "#include <stdio.h>" : "#include <iostream>",
    lang === "c" ? "int main(void) {" : "int main() {",
    `    int a[] = {${p.a.join(", ")}};`,
    "    int seen[32] = {0}, cnt[32] = {0}, pos[64];",
    "    for (int v = 0; v < 64; v++) pos[v] = -1;",
    `    for (int i = 0; i < ${n}; i++) cnt[a[i]]++;`,
    "    int rep = -1, uq = -1, pi = -1, pj = -1;",
    rep,
    uq,
    `    for (int j = 0; j < ${n}; j++) {`,
    ...(mut === "selfPair" ? ["        pos[a[j]] = j;"] : []),
    `        int c = ${p.t} - a[j];`,
    "        if (c >= 0 && c < 64 && pos[c] != -1) { pi = pos[c]; pj = j; break; }",
    ...(mut === "selfPair" ? [] : ["        pos[a[j]] = j;"]),
    "    }",
    "    (void)seen;",
    pr,
    "    return 0;",
    "}",
  ].join("\n");
}

function java(p: P, mut: Mut): string {
  const rep = mut === "firstDup"
    ? "        for (int x : a) if (cnt.get(x) > 1) { rep = x; break; }"
    : "        for (int x : a) { if (seen.contains(x)) { rep = x; break; } seen.add(x); }";
  const uq = mut === "keyOrder"
    ? "        for (int v = 0; v < 32; v++) if (cnt.getOrDefault(v, 0) == 1) { uq = v; break; }"
    : "        for (int x : a) if (cnt.get(x) == 1) { uq = x; break; }";
  return [
    "import java.util.*;",
    "public class Main {",
    "    public static void main(String[] args) {",
    `        int[] a = {${p.a.join(", ")}};`,
    "        Map<Integer, Integer> cnt = new HashMap<>(), pos = new HashMap<>();",
    "        Set<Integer> seen = new HashSet<>();",
    "        for (int x : a) cnt.merge(x, 1, Integer::sum);",
    "        int rep = -1, uq = -1, pi = -1, pj = -1;",
    rep,
    uq,
    "        for (int j = 0; j < a.length; j++) {",
    ...(mut === "selfPair" ? ["            pos.put(a[j], j);"] : []),
    `            int c = ${p.t} - a[j];`,
    "            if (pos.containsKey(c)) { pi = pos.get(c); pj = j; break; }",
    ...(mut === "selfPair" ? [] : ["            pos.put(a[j], j);"]),
    "        }",
    '        System.out.println("first_repeated=" + rep + " first_unique=" + uq + " pair=" + pi + "," + pj);',
    "    }",
    "}",
  ].join("\n");
}

function python(p: P, mut: Mut): string {
  const rep = mut === "firstDup"
    ? ["for x in a:", "    if cnt[x] > 1:", "        rep = x", "        break"]
    : ["seen = set()", "for x in a:", "    if x in seen:", "        rep = x", "        break", "    seen.add(x)"];
  const uq = mut === "keyOrder"
    ? ["for v in range(32):", "    if cnt.get(v, 0) == 1:", "        uq = v", "        break"]
    : ["for x in a:", "    if cnt[x] == 1:", "        uq = x", "        break"];
  return [
    `a = [${p.a.join(", ")}]`,
    "cnt, pos = {}, {}",
    "for x in a:",
    "    cnt[x] = cnt.get(x, 0) + 1",
    "rep = uq = pi = pj = -1",
    ...rep,
    ...uq,
    "for j, x in enumerate(a):",
    ...(mut === "selfPair" ? ["    pos[x] = j"] : []),
    `    c = ${p.t} - x`,
    "    if c in pos:",
    "        pi, pj = pos[c], j",
    "        break",
    ...(mut === "selfPair" ? [] : ["    pos[x] = j"]),
    'print(f"first_repeated={rep} first_unique={uq} pair={pi},{pj}")',
  ].join("\n");
}

function program(lang: Lang, p: P, mut: Mut): string {
  return lang === "python" ? python(p, mut) : lang === "java" ? java(p, mut) : cFamily(lang, p, mut);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];
const MUTS: Mut[] = ["firstDup", "keyOrder", "selfPair"];

export const template: Template = {
  id: "tpl-hash-apps",
  version: "1",
  nodeIds: ["ds.hash.applications"],
  type: "output",
  subconcepts: ["two-sum-hash", "duplicate-detection", "frequency-hash", "first-unique"],
  languages: LANGS,
  seeds: 160,
  generate(seed) {
    const r = prng(seed + 6161);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const extra = { easy: 0, medium: 1, hard: 2, exam_plus: 3 }[difficulty];
    // Shape: x, y, y, x (first repeated y, first value with a duplicate x), then distinct values that include
    // h = t/2 once, and a pair (p, q) with p + q = t completing AFTER h, so the self-pair trap fires first.
    const vals = r.shuffle(Array.from({ length: 15 }, (_, i) => i + 1));
    const [x, y, h] = vals;
    const t = 2 * h;
    const rest = vals.slice(3).filter((v) => v !== t - v && t - v >= 1 && t - v <= 15 && ![x, y, h, t - v].includes(v) && ![x, y, h].includes(t - v));
    if (rest.length === 0) return null;
    const pv = rest[0], qv = t - pv;
    const fillers = vals.slice(3).filter((v) => ![pv, qv].includes(v) && !vals.slice(3).some((w) => w !== v && w + v === t && [pv, qv].includes(w))).slice(0, 2 + extra);
    const tail = r.shuffle([...fillers, pv]);
    const a = [x, y, y, x, ...tail.slice(0, 1), h, ...tail.slice(1), qv];
    const p: P = { a, t };
    const right = simulate(p, null);
    if (/=-1/.test(right) || right.includes("pair=-1")) return null; // every part must have an answer
    const outs = new Set([right]);
    for (const m of MUTS) { const o = simulate(p, m); if (o === right) return null; outs.add(o); }
    if (outs.size < 4) return null;
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["seen", "duplicate-detection"], ["cnt", "frequency-hash"], ["== 1", "first-unique"], [`${t} - `, "two-sum-hash"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, p, mm)]));
    return {
      params: p,
      stem: `For the array [${a.join(", ")}], the program finds the first element that repeats an earlier one, the first element (in array order) occurring exactly once, and the first index pair (i, j) with i < j whose values sum to ${t}, using hash tables. What is printed?`,
      difficulty,
      watchedVars: ["rep", "uq", "pi", "pj"],
      code,
      lineTags,
      mutations: [
        { tag: "first-dup-vs-first-repeated", whyWrong: "This output reports the first value that has a duplicate anywhere. The scan should report the first element whose value was ALREADY seen earlier in the array.", code: mut("firstDup") },
        { tag: "first-unique-order", whyWrong: "This output picks the smallest unique value, as if iterating the keys. The first unique element is found by scanning the array in order.", code: mut("keyOrder") },
        { tag: "two-sum-self-pair", whyWrong: `This output stores a[j] before looking up its complement, so a value of ${t / 2} can pair with itself. Look up first, then insert.`, code: mut("selfPair") },
      ],
      explain: (answer) => "First repeated: walk the array with a set and stop at the first value already in it. First unique: count everything first, then walk the array again and stop at the first count of 1. Two-sum: for each j, look up target − a[j] among earlier indices before storing a[j]. Output: " + answer,
    };
  },
};
