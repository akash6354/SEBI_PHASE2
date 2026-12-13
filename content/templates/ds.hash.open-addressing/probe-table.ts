/**
 * Random keys (with deliberate collisions) are inserted into a small open-addressed table using linear or
 * quadratic probing (chosen by the seed); the program prints the final table. Wrong options are the outputs of
 * programs with one classic mistake: the other probing method, overwriting on collision, or ignoring the hash
 * and filling from slot 0. Every program terminates (at most m probes per key, keys < m).
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Kind = "linear" | "quadratic";
type Mut = null | "other" | "overwrite" | "fromzero";

function stepExpr(kind: Kind, lang: Lang): string {
  const m = lang === "c" ? "M" : "m";
  return kind === "linear" ? `(h + i) % ${m}` : `(h + i * i) % ${m}`;
}

function simulate(keys: number[], m: number, kind: Kind, mut: Mut): string {
  const t: (number | null)[] = new Array(m).fill(null);
  const k2: Kind = mut === "other" ? (kind === "linear" ? "quadratic" : "linear") : kind;
  for (const k of keys) {
    const h = mut === "fromzero" ? 0 : k % m;
    for (let i = 0; i < m; i++) {
      const idx = mut === "overwrite" ? h : mut === "fromzero" ? (h + i) % m : k2 === "linear" ? (h + i) % m : (h + i * i) % m;
      if (t[idx] === null || mut === "overwrite") { t[idx] = k; break; }
    }
  }
  return t.map((v) => (v === null ? "-" : String(v))).join(" ");
}

function program(lang: Lang, keys: number[], m: number, kind: Kind, mut: Mut): string {
  const k2: Kind = mut === "other" ? (kind === "linear" ? "quadratic" : "linear") : kind;
  const hExpr = mut === "fromzero" ? "0" : lang === "c" ? "k % M" : "k % m";
  const idx = mut === "overwrite" ? "h" : mut === "fromzero" ? stepExpr("linear", lang) : stepExpr(k2, lang);
  if (lang === "python") {
    const cond = mut === "overwrite" ? "True" : "table[idx] is None";
    return [`m = ${m}`, "table = [None] * m", `for k in [${keys.join(", ")}]:`, `    h = ${hExpr}`, "    for i in range(m):", `        idx = ${idx}`, `        if ${cond}:`, "            table[idx] = k", "            break",
      "print(*[\"-\" if v is None else v for v in table])"].join("\n");
  }
  if (lang === "java") {
    const cond = mut === "overwrite" ? "true" : "table[idx] == null";
    return ["public class Main {", "    public static void main(String[] args) {", `        int m = ${m};`, "        Integer[] table = new Integer[m];", `        for (int k : new int[]{${keys.join(", ")}}) {`, `            int h = ${hExpr};`,
      "            for (int i = 0; i < m; i++) {", `                int idx = ${idx};`, `                if (${cond}) { table[idx] = k; break; }`, "            }", "        }", "        StringBuilder sb = new StringBuilder();",
      "        for (Integer v : table) sb.append(v == null ? \"-\" : v.toString()).append(' ');", "        System.out.println(sb.toString().trim());", "    }", "}"].join("\n");
  }
  if (lang === "cpp") {
    const condCpp = mut === "overwrite" ? "true" : "!used[idx]";
    return ["#include <iostream>", "#include <vector>", "int main() {", `    const int m = ${m};`, `    std::vector<int> keys = {${keys.join(", ")}}, table(m);`, "    std::vector<bool> used(m, false);", "    for (int k : keys) {", `        int h = ${hExpr};`,
      "        for (int i = 0; i < m; i++) {", `            int idx = ${idx};`, `            if (${condCpp}) { table[idx] = k; used[idx] = true; break; }`, "        }", "    }",
      "    for (int j = 0; j < m; j++) {", "        if (j) std::cout << ' ';", "        if (used[j]) std::cout << table[j]; else std::cout << '-';", "    }", "    std::cout << std::endl;", "    return 0;", "}"].join("\n");
  }
  const cond = mut === "overwrite" ? "1" : "!used[idx]";
  return ["#include <stdio.h>", `#define M ${m}`, "int main(void) {", `    int keys[] = {${keys.join(", ")}}, table[M] = {0}, used[M] = {0};`, `    for (int j = 0; j < ${keys.length}; j++) {`, "        int k = keys[j];", `        int h = ${hExpr};`,
    "        for (int i = 0; i < M; i++) {", `            int idx = ${idx};`, `            if (${cond}) { table[idx] = k; used[idx] = 1; break; }`, "        }", "    }",
    "    for (int j = 0; j < M; j++) {", "        if (j) printf(\" \");", "        if (used[j]) printf(\"%d\", table[j]); else printf(\"-\");", "    }", "    printf(\"\\n\");", "    return 0;", "}"].join("\n");
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];
const NAME: Record<Kind, string> = { linear: "LINEAR probing (h + i) mod m", quadratic: "QUADRATIC probing (h + i²) mod m" };

export const template: Template = {
  id: "tpl-hash-probe-table",
  version: "1",
  nodeIds: ["ds.hash.open-addressing"],
  type: "output",
  subconcepts: ["linear-probing", "quadratic-probing", "probe-sequence"],
  languages: LANGS,
  seeds: 240,
  generate(seed) {
    const r = prng(seed + 24680);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const m = difficulty === "easy" || difficulty === "medium" ? 7 : 11;
    const n = { easy: 4, medium: 5, hard: 5, exam_plus: 6 }[difficulty];
    const kind: Kind = Math.floor(seed / 4) % 2 === 0 ? "linear" : "quadratic";
    // pick one or two "hot" home slots so collisions are guaranteed
    const hot = [r.int(0, m - 1), r.int(0, m - 1)];
    const keys: number[] = [];
    while (keys.length < n) {
      const home = r.chance(0.7) ? r.pick(hot) : r.int(0, m - 1);
      const k = home + m * r.int(1, 6);
      if (!keys.includes(k)) keys.push(k);
    }
    const right = simulate(keys, m, kind, null);
    const outs = new Set((["other", "overwrite", "fromzero"] as const).map((x) => simulate(keys, m, kind, x)).filter((o) => o !== right));
    if (outs.size < 3) return null;
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, keys, m, kind, null);
      lineTags[l] = tagLines(code[l]!, [["idx = ", kind === "linear" ? "linear-probing" : "quadratic-probing"], ["h = ", "probe-sequence"]]);
    }
    const WHY: Record<Exclude<Mut, null>, [string, string]> = {
      other: ["hash-probe-step", kind === "linear" ? "That is quadratic probing; this code steps by 1 each time." : "That is linear probing; this code adds i² each time."],
      overwrite: ["hash-probe-step", "That overwrites the occupant on a collision. Open addressing keeps probing until it finds an EMPTY slot."],
      fromzero: ["hash-probe-step", "That ignores the hash and fills slots from index 0. Each key starts at its home slot k mod m."],
    };
    return {
      params: { keys, m, kind },
      stem: `Keys ${keys.join(", ")} are inserted in this order into a table of size ${m} with h(k) = k mod ${m} and ${NAME[kind]}. What is printed (- = empty)?`,
      difficulty,
      watchedVars: ["table"],
      code,
      lineTags,
      mutations: (Object.keys(WHY) as Exclude<Mut, null>[]).map((x) => ({ tag: WHY[x][0], whyWrong: WHY[x][1], code: Object.fromEntries(LANGS.map((l) => [l, program(l, keys, m, kind, x)])) })),
      explain: (answer) => `Each key starts at k mod ${m}; on a collision it tries ${kind === "linear" ? "h + 1, h + 2, …" : "h + 1, h + 4, h + 9, …"} (mod ${m}) until a slot is empty. Final table: ${answer}`,
    };
  },
};
