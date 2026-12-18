/**
 * Output questions on separate chaining: keys are inserted into a table of m buckets with h(k) = k % m, each
 * new key going to the FRONT of its bucket's chain. The program prints every bucket's chain and then the number
 * of key comparisons a successful search for q makes. Wrong options are executed mutations: insertion at the
 * tail, a colliding key overwriting the bucket, and search treated as always costing one comparison.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "tail" | "overwrite" | "costOne";

function cFamily(lang: "c" | "cpp", keys: number[], m: number, q: number, mut: Mut): string {
  const n = keys.length;
  const ins = mut === "tail"
    ? ["        pool[i].next = NULL;", "        if (table[b] == NULL) table[b] = &pool[i];", "        else { struct node *t = table[b]; while (t->next != NULL) t = t->next; t->next = &pool[i]; }"]
    : mut === "overwrite"
      ? ["        pool[i].next = NULL;", "        table[b] = &pool[i];"]
      : ["        pool[i].next = table[b];", "        table[b] = &pool[i];"];
  const show = lang === "c"
    ? [`    for (int b = 0; b < ${m}; b++) {`, '        printf("%d:", b);', '        for (struct node *p = table[b]; p != NULL; p = p->next) printf(" %d", p->key);', '        printf("\\n");', "    }"]
    : [`    for (int b = 0; b < ${m}; b++) {`, '        std::cout << b << ":";', '        for (struct node *p = table[b]; p != NULL; p = p->next) std::cout << " " << p->key;', "        std::cout << std::endl;", "    }"];
  const search = mut === "costOne"
    ? [lang === "c" ? '    printf("compares=%d\\n", 1);' : '    std::cout << "compares=" << 1 << std::endl;']
    : [
        `    int q = ${q}, c = 0;`,
        `    for (struct node *p = table[q % ${m}]; p != NULL; p = p->next) { c++; if (p->key == q) break; }`,
        lang === "c" ? '    printf("compares=%d\\n", c);' : '    std::cout << "compares=" << c << std::endl;',
      ];
  return [
    lang === "c" ? "#include <stdio.h>" : "#include <iostream>\n#include <cstddef>",
    "struct node { int key; struct node *next; };",
    `static struct node pool[${n}];`,
    `static struct node *table[${m}];`,
    lang === "c" ? "int main(void) {" : "int main() {",
    `    int keys[] = {${keys.join(", ")}};`,
    `    for (int i = 0; i < ${n}; i++) {`,
    `        int b = keys[i] % ${m};`,
    "        pool[i].key = keys[i];",
    ...ins,
    "    }",
    ...show,
    ...search,
    "    return 0;",
    "}",
  ].join("\n");
}

function java(keys: number[], m: number, q: number, mut: Mut): string {
  const ins = mut === "tail"
    ? ["            if (table[b] == null) table[b] = nd;", "            else { Node t = table[b]; while (t.next != null) t = t.next; t.next = nd; }"]
    : mut === "overwrite"
      ? ["            table[b] = nd;"]
      : ["            nd.next = table[b];", "            table[b] = nd;"];
  const search = mut === "costOne"
    ? ['        System.out.println("compares=" + 1);']
    : [
        `        int q = ${q}, c = 0;`,
        `        for (Node p = table[q % ${m}]; p != null; p = p.next) { c++; if (p.key == q) break; }`,
        '        System.out.println("compares=" + c);',
      ];
  return [
    "public class Main {",
    "    static class Node { int key; Node next; Node(int k) { key = k; } }",
    "    public static void main(String[] args) {",
    `        int[] keys = {${keys.join(", ")}};`,
    `        Node[] table = new Node[${m}];`,
    "        for (int k : keys) {",
    `            int b = k % ${m};`,
    "            Node nd = new Node(k);",
    ...ins,
    "        }",
    `        for (int b = 0; b < ${m}; b++) {`,
    '            StringBuilder s = new StringBuilder(b + ":");',
    "            for (Node p = table[b]; p != null; p = p.next) s.append(' ').append(p.key);",
    "            System.out.println(s);",
    "        }",
    ...search,
    "    }",
    "}",
  ].join("\n");
}

function python(keys: number[], m: number, q: number, mut: Mut): string {
  const ins = mut === "tail" ? "    table[b].append(k)" : mut === "overwrite" ? "    table[b] = [k]" : "    table[b].insert(0, k)";
  const search = mut === "costOne"
    ? ['print(f"compares={1}")']
    : [`q, c = ${q}, 0`, `for k in table[q % ${m}]:`, "    c += 1", "    if k == q:", "        break", 'print(f"compares={c}")'];
  return [
    `keys = [${keys.join(", ")}]`,
    `table = [[] for _ in range(${m})]`,
    "for k in keys:",
    `    b = k % ${m}`,
    ins,
    `for b in range(${m}):`,
    '    print(f"{b}:", *table[b])',
    ...search,
  ].join("\n");
}

function program(lang: Lang, keys: number[], m: number, q: number, mut: Mut): string {
  return lang === "python" ? python(keys, m, q, mut) : lang === "java" ? java(keys, m, q, mut) : cFamily(lang, keys, m, q, mut);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-hash-chaining",
  version: "1",
  nodeIds: ["ds.hash.chaining"],
  type: "output",
  subconcepts: ["chaining-insert", "chaining-search-cost", "chain-length"],
  languages: LANGS,
  seeds: 100,
  generate(seed) {
    const r = prng(seed + 8484);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const m = { easy: 5, medium: 6, hard: 7, exam_plus: 7 }[difficulty];
    const n = { easy: 6, medium: 7, hard: 8, exam_plus: 9 }[difficulty];
    const keys = r.shuffle(Array.from({ length: 60 }, (_, i) => i + 1)).slice(0, n);
    // Candidates for q: keys that end up behind at least one later key in their chain (head insertion).
    const cands = keys.filter((k, i) => keys.slice(i + 1).some((j) => j % m === k % m));
    if (cands.length === 0) return null;
    const q = difficulty === "easy" || difficulty === "medium" ? cands[cands.length - 1] : cands[0];
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, keys, m, q, null);
      lineTags[l] = tagLines(code[l]!, [[`% ${m};`, "chaining-insert"], ["next = table[b]", "chaining-insert"], ["insert(0, k)", "chaining-insert"], ["c++", "chaining-search-cost"], ["c += 1", "chaining-search-cost"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, keys, m, q, mm)]));
    return {
      params: { keys, m, q },
      stem: `Keys ${keys.join(", ")} are inserted in this order into a hash table of ${m} buckets using h(k) = k % ${m} and separate chaining, with each new key added at the FRONT of its chain. The program prints every chain and the number of comparisons needed to find ${q}. What is printed?`,
      difficulty,
      watchedVars: ["b", "c"],
      code,
      lineTags,
      mutations: [
        { tag: "chain-insert-tail-assumed", whyWrong: "This output appends new keys at the end of the chain. Here each key is linked in at the front, so later keys come first.", code: mut("tail") },
        { tag: "chain-overwrite", whyWrong: "This output lets a colliding key replace the one already in the bucket. Chaining keeps every key; collisions just make the chain longer.", code: mut("overwrite") },
        { tag: "chain-search-cost-wrong", whyWrong: `This output assumes a search always takes one comparison. ${q} sits behind other keys in its chain, so each of those is compared first.`, code: mut("costOne") },
      ],
      explain: (answer) => `Compute k % ${m} for each key and link it at the front of that bucket, so each chain lists its keys in reverse insertion order. A search walks its chain from the front, comparing every key until it reaches ${q}. Output:\n${answer}`,
    };
  },
};
