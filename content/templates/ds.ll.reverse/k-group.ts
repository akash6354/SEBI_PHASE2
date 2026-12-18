/**
 * Output questions on reversing a singly linked list in groups of k: each full group of k nodes is reversed in
 * place, and a final group with fewer than k nodes is left as it is. The list is built from an array (C/C++ use
 * a static node pool, so nothing is leaked), reversed with the recursive revk, and printed. Wrong options are
 * executed mutations: the short leftover group reversed too, the whole list reversed, printing from the old
 * head, only the first group reversed (rest left in order).
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "leftoverReversed" | "fullReverse" | "oldHead" | "firstOnly";

function cFamily(lang: "c" | "cpp", vals: number[], k: number, mut: Mut): string {
  const kk = mut === "fullReverse" ? vals.length : k;
  const out = lang === "c" ? 'printf(first ? "%d" : " %d", p->val); first = 0;' : 'std::cout << (first ? "" : " ") << p->val; first = 0;';
  return [
    lang === "c" ? "#include <stdio.h>" : "#include <iostream>\n#include <cstddef>",
    "struct node { int val; struct node *next; };",
    `static struct node pool[${vals.length}];`,
    "struct node *revk(struct node *head, int k) {",
    "    struct node *t = head;",
    "    int cnt = 0;",
    "    while (t != NULL && cnt < k) { t = t->next; cnt++; }",
    mut === "leftoverReversed" ? "    if (cnt == 0) return head;" : "    if (cnt < k) return head;",
    `    struct node *prev = ${mut === "firstOnly" ? "t" : "revk(t, k)"}, *cur = head;`,
    "    for (int i = 0; i < cnt; i++) { struct node *nx = cur->next; cur->next = prev; prev = cur; cur = nx; }",
    "    return prev;",
    "}",
    lang === "c" ? "int main(void) {" : "int main() {",
    `    int vals[] = {${vals.join(", ")}};`,
    `    for (int i = 0; i < ${vals.length}; i++) { pool[i].val = vals[i]; pool[i].next = (i + 1 < ${vals.length}) ? &pool[i + 1] : NULL; }`,
    "    struct node *head = &pool[0];",
    `    struct node *nh = revk(head, ${kk});`,
    mut === "oldHead" ? "    (void)nh;\n    int first = 1;\n    for (struct node *p = head; p != NULL; p = p->next) { " + out + " }" : "    int first = 1;\n    for (struct node *p = nh; p != NULL; p = p->next) { " + out + " }",
    lang === "c" ? '    printf("\\n");' : "    std::cout << std::endl;",
    "    return 0;",
    "}",
  ].join("\n");
}

function java(vals: number[], k: number, mut: Mut): string {
  const kk = mut === "fullReverse" ? vals.length : k;
  return [
    "public class Main {",
    "    static class Node { int val; Node next; Node(int v) { val = v; } }",
    "    static Node revk(Node head, int k) {",
    "        Node t = head;",
    "        int cnt = 0;",
    "        while (t != null && cnt < k) { t = t.next; cnt++; }",
    mut === "leftoverReversed" ? "        if (cnt == 0) return head;" : "        if (cnt < k) return head;",
    `        Node prev = ${mut === "firstOnly" ? "t" : "revk(t, k)"}, cur = head;`,
    "        for (int i = 0; i < cnt; i++) { Node nx = cur.next; cur.next = prev; prev = cur; cur = nx; }",
    "        return prev;",
    "    }",
    "    public static void main(String[] args) {",
    `        int[] vals = {${vals.join(", ")}};`,
    "        Node head = new Node(vals[0]), tail = head;",
    "        for (int i = 1; i < vals.length; i++) { tail.next = new Node(vals[i]); tail = tail.next; }",
    `        Node nh = revk(head, ${kk});`,
    "        StringBuilder s = new StringBuilder();",
    `        for (Node p = ${mut === "oldHead" ? "head" : "nh"}; p != null; p = p.next) s.append(s.length() > 0 ? " " : "").append(p.val);`,
    "        System.out.println(s);",
    "    }",
    "}",
  ].join("\n");
}

function python(vals: number[], k: number, mut: Mut): string {
  const kk = mut === "fullReverse" ? vals.length : k;
  return [
    "class Node:",
    "    def __init__(self, val):",
    "        self.val, self.next = val, None",
    "def revk(head, k):",
    "    t, cnt = head, 0",
    "    while t is not None and cnt < k:",
    "        t, cnt = t.next, cnt + 1",
    mut === "leftoverReversed" ? "    if cnt == 0:" : "    if cnt < k:",
    "        return head",
    `    prev, cur = ${mut === "firstOnly" ? "t" : "revk(t, k)"}, head`,
    "    for _ in range(cnt):",
    "        nx = cur.next",
    "        cur.next = prev",
    "        prev, cur = cur, nx",
    "    return prev",
    `vals = [${vals.join(", ")}]`,
    "head = tail = Node(vals[0])",
    "for v in vals[1:]:",
    "    tail.next = Node(v)",
    "    tail = tail.next",
    `nh = revk(head, ${kk})`,
    "out = []",
    `p = ${mut === "oldHead" ? "head" : "nh"}`,
    "while p is not None:",
    "    out.append(str(p.val))",
    "    p = p.next",
    'print(" ".join(out))',
  ].join("\n");
}

function program(lang: Lang, vals: number[], k: number, mut: Mut): string {
  return lang === "python" ? python(vals, k, mut) : lang === "java" ? java(vals, k, mut) : cFamily(lang, vals, k, mut);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-ll-k-group",
  version: "1",
  nodeIds: ["ds.ll.reverse"],
  type: "output",
  subconcepts: ["ll-reverse-k-group", "ll-reverse-iterative", "ll-reverse-pointer-order"],
  languages: LANGS,
  seeds: 100,
  generate(seed) {
    const r = prng(seed + 5151);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const n = { easy: 7, medium: 7, hard: 8, exam_plus: 9 }[difficulty];
    const k = { easy: 2, medium: 3, hard: 3, exam_plus: 4 }[difficulty];
    if (n % k === 0 || n < 2 * k) return null; // need a short leftover group and at least two full groups
    const vals = r.shuffle(Array.from({ length: 30 }, (_, i) => i + 1)).slice(0, n);
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, vals, k, null);
      lineTags[l] = tagLines(code[l]!, [["cnt < k", "ll-reverse-k-group"], ["revk(t, k)", "ll-reverse-k-group"], ["next = prev", "ll-reverse-pointer-order"], ["cur.next = prev", "ll-reverse-pointer-order"], ["for (int i = 0; i < cnt", "ll-reverse-iterative"], ["for _ in range(cnt)", "ll-reverse-iterative"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, vals, k, mm)]));
    return {
      params: { vals, k },
      stem: `The list ${vals.join(" → ")} is reversed in groups of k = ${k}; a final group with fewer than ${k} nodes is left unchanged. The new list is printed. What is printed?`,
      difficulty,
      watchedVars: ["prev", "cur", "cnt"],
      code,
      lineTags,
      mutations: [
        { tag: "ll-reverse-k-leftover", whyWrong: `This output also reverses the final short group. Only groups with exactly ${k} nodes are reversed; the leftover keeps its order.`, code: mut("leftoverReversed") },
        { tag: "ll-k-group-as-full", whyWrong: "This is the whole list reversed. Group reversal reverses each block of k separately and keeps the blocks in their original order.", code: mut("fullReverse") },
        { tag: "ll-reverse-returns-old-head", whyWrong: "This output starts printing from the old head, which is now the last node of the first group, so the first part of the list is missing.", code: mut("oldHead") },
        { tag: "ll-k-group-rest-skipped", whyWrong: "This output reverses only the first group and leaves the rest in its original order. The recursion must reverse every full group.", code: mut("firstOnly") },
      ],
      explain: (answer) => `Split the list into blocks of ${k}: reverse each full block, keep the short final block as it is, and join the blocks in order. Output: ${answer}`,
    };
  },
};
