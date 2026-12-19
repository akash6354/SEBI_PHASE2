/**
 * Output questions on load factor and rehashing: a chained hash table starts with 4 buckets, h(k) = k % cap,
 * new keys appended to the end of their chain. After each insertion, if the load factor count/cap exceeds 3/4
 * (count * 4 > cap * 3), the capacity doubles and every key is re-inserted (old buckets in order, each chain
 * front to back) using the new capacity. Prints the final capacity, number of resizes, load factor as a
 * fraction, and the non-empty buckets.
 * Wrong options are executed mutations: resizing at load >= 3/4, copying buckets unchanged instead of
 * rehashing, and the load factor written as cap/count.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "thresholdGe" | "copyBuckets" | "loadInverted";

function cFamily(lang: "c" | "cpp", keys: number[], mut: Mut): string {
  const cond = mut === "thresholdGe" ? "cnt * 4 >= cap * 3" : "cnt * 4 > cap * 3";
  const re = mut === "copyBuckets"
    ? ["            for (int b = 0; b < cap; b++) { nl[b] = len[b]; for (int j = 0; j < len[b]; j++) nt[b][j] = tab[b][j]; }"]
    : ["            for (int b = 0; b < cap; b++)", "                for (int j = 0; j < len[b]; j++) { int k = tab[b][j], d = k % (cap * 2); nt[d][nl[d]++] = k; }"];
  const ld = mut === "loadInverted" ? "cap, cnt" : "cnt, cap";
  const out = lang === "c"
    ? [`    printf("cap=%d resizes=%d load=%d/%d\\n", cap, rs, ${ld});`, "    for (int b = 0; b < cap; b++) if (len[b] > 0) {", '        printf("%d:", b);', '        for (int j = 0; j < len[b]; j++) printf(" %d", tab[b][j]);', '        printf("\\n");', "    }"]
    : [`    std::cout << "cap=" << cap << " resizes=" << rs << " load=" << ${ld.split(", ")[0]} << "/" << ${ld.split(", ")[1]} << std::endl;`, "    for (int b = 0; b < cap; b++) if (len[b] > 0) {", '        std::cout << b << ":";', '        for (int j = 0; j < len[b]; j++) std::cout << " " << tab[b][j];', "        std::cout << std::endl;", "    }"];
  return [
    lang === "c" ? "#include <stdio.h>\n#include <string.h>" : "#include <iostream>\n#include <cstring>",
    "static int tab[64][16], len[64], nt[64][16], nl[64];",
    lang === "c" ? "int main(void) {" : "int main() {",
    `    int keys[] = {${keys.join(", ")}};`,
    "    int cap = 4, cnt = 0, rs = 0;",
    `    for (int i = 0; i < ${keys.length}; i++) {`,
    "        int k = keys[i], b = k % cap;",
    "        tab[b][len[b]++] = k;",
    "        cnt++;",
    `        if (${cond}) {`,
    "            memset(nl, 0, sizeof nl);",
    ...re,
    "            cap *= 2; rs++;",
    "            memcpy(tab, nt, sizeof tab); memcpy(len, nl, sizeof len);",
    "        }",
    "    }",
    ...out,
    "    return 0;",
    "}",
  ].join("\n");
}

function java(keys: number[], mut: Mut): string {
  const cond = mut === "thresholdGe" ? "cnt * 4 >= cap * 3" : "cnt * 4 > cap * 3";
  const re = mut === "copyBuckets"
    ? ["                for (int b = 0; b < cap; b++) nt.get(b).addAll(tab.get(b));"]
    : ["                for (List<Integer> ch : tab) for (int x : ch) nt.get(x % (cap * 2)).add(x);"];
  const ld = mut === "loadInverted" ? 'cap + "/" + cnt' : 'cnt + "/" + cap';
  return [
    "import java.util.*;",
    "public class Main {",
    "    static List<List<Integer>> make(int n) { List<List<Integer>> t = new ArrayList<>(); for (int i = 0; i < n; i++) t.add(new ArrayList<>()); return t; }",
    "    public static void main(String[] args) {",
    `        int[] keys = {${keys.join(", ")}};`,
    "        int cap = 4, cnt = 0, rs = 0;",
    "        List<List<Integer>> tab = make(cap);",
    "        for (int k : keys) {",
    "            tab.get(k % cap).add(k);",
    "            cnt++;",
    `            if (${cond}) {`,
    "                List<List<Integer>> nt = make(cap * 2);",
    ...re,
    "                tab = nt; cap *= 2; rs++;",
    "            }",
    "        }",
    `        System.out.println("cap=" + cap + " resizes=" + rs + " load=" + ${ld});`,
    "        for (int b = 0; b < cap; b++) if (!tab.get(b).isEmpty()) {",
    '            StringBuilder s = new StringBuilder(b + ":");',
    "            for (int k : tab.get(b)) s.append(' ').append(k);",
    "            System.out.println(s);",
    "        }",
    "    }",
    "}",
  ].join("\n");
}

function python(keys: number[], mut: Mut): string {
  const cond = mut === "thresholdGe" ? "cnt * 4 >= cap * 3" : "cnt * 4 > cap * 3";
  const re = mut === "copyBuckets"
    ? ["        for b in range(cap):", "            nt[b].extend(tab[b])"]
    : ["        for ch in tab:", "            for k in ch:", "                nt[k % (cap * 2)].append(k)"];
  const ld = mut === "loadInverted" ? "{cap}/{cnt}" : "{cnt}/{cap}";
  return [
    `keys = [${keys.join(", ")}]`,
    "cap, cnt, rs = 4, 0, 0",
    "tab = [[] for _ in range(cap)]",
    "for k in keys:",
    "    tab[k % cap].append(k)",
    "    cnt += 1",
    `    if ${cond}:`,
    "        nt = [[] for _ in range(cap * 2)]",
    ...re,
    "        tab, cap, rs = nt, cap * 2, rs + 1",
    `print(f"cap={cap} resizes={rs} load=${ld}")`,
    "for b in range(cap):",
    "    if tab[b]:",
    '        print(f"{b}:", *tab[b])',
  ].join("\n");
}

function program(lang: Lang, keys: number[], mut: Mut): string {
  return lang === "python" ? python(keys, mut) : lang === "java" ? java(keys, mut) : cFamily(lang, keys, mut);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-hash-rehash",
  version: "1",
  nodeIds: ["ds.hash.load-rehash"],
  type: "output",
  subconcepts: ["load-factor", "rehash-threshold", "table-resize"],
  languages: LANGS,
  seeds: 100,
  generate(seed) {
    const r = prng(seed + 2727);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    // 6 and 12 keys are exactly where ">" and ">=" end with different capacities (and at least one resize happens).
    const n = { easy: 6, medium: 6, hard: 12, exam_plus: 12 }[difficulty];
    const keys = r.shuffle(Array.from({ length: 99 }, (_, i) => i + 1)).slice(0, n);
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, keys, null);
      lineTags[l] = tagLines(code[l]!, [["cnt * 4 > cap * 3", "rehash-threshold"], ["cap * 2", "table-resize"], ["load=", "load-factor"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, keys, mm)]));
    return {
      params: { keys },
      stem: `Keys ${keys.join(", ")} are inserted into a chained hash table that starts with 4 buckets (h(k) = k % capacity, new keys at the end of the chain). Whenever the load factor exceeds 0.75 after an insertion, the capacity doubles and all keys are rehashed. What is printed?`,
      difficulty,
      watchedVars: ["cap", "cnt", "rs"],
      code,
      lineTags,
      mutations: [
        { tag: "threshold-miscount", whyWrong: "This output resizes when the load factor reaches exactly 0.75. The rule is to resize only when it EXCEEDS 0.75 (for example 3/4 does not trigger it, 4/4 does).", code: mut("thresholdGe") },
        { tag: "rehash-why-wrong", whyWrong: "This output copies each bucket unchanged into the bigger table. After resizing, every key must be rehashed with the new capacity, because k % capacity changes.", code: mut("copyBuckets") },
        { tag: "load-factor-inverted", whyWrong: "This output writes the load factor as buckets / keys. Load factor = number of keys ÷ number of buckets.", code: mut("loadInverted") },
      ],
      explain: (answer) => "Track count/capacity after each insertion: with 4 buckets the 4th key pushes it to 4/4 > 0.75, so capacity doubles to 8 and every key moves to k % 8; at 8 buckets the 7th key (7/8) triggers the next doubling. Load factor = keys ÷ buckets. Output:\n" + answer,
    };
  },
};
