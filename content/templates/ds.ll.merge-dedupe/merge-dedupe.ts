/**
 * Output questions on merging two sorted singly linked lists with a dummy head and then removing duplicates
 * from the sorted result (keep one copy of each value). A appears with one value twice, and that value also
 * appears in B, so the merged list contains a run of three equal values. B always has the larger tail, so the
 * leftover after the loop comes from B. Prints the merged list, then the de-duplicated list.
 * Wrong options are executed mutations: only A's leftover attached, dummy node printed, lists concatenated
 * instead of merged, advancing after an unlink (misses one copy in a run of three), removing every copy of a
 * repeated value.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "remainderLost" | "dummyReturned" | "concatenated" | "advanceAfterDelete" | "removesAll";

function cFamily(lang: "c" | "cpp", a: number[], b: number[], mut: Mut): string {
  const NA = a.length, NB = b.length;
  const show = lang === "c"
    ? ['static void show(const char *label, struct node *p) {', '    printf("%s", label);', '    for (; p != NULL; p = p->next) printf(" %d", p->val);', '    printf("\\n");', '}']
    : ['static void show(const char *label, struct node *p) {', '    std::cout << label;', '    for (; p != NULL; p = p->next) std::cout << " " << p->val;', '    std::cout << std::endl;', '}'];
  const merge = mut === "concatenated"
    ? [`    A[${NA - 1}].next = &B[0];`, "    struct node *head = &A[0];"]
    : [
        "    struct node dummy;",
        "    dummy.val = 0; dummy.next = NULL;",
        "    struct node *t = &dummy, *a = &A[0], *b = &B[0];",
        "    while (a != NULL && b != NULL) {",
        "        if (a->val <= b->val) { t->next = a; a = a->next; }",
        "        else { t->next = b; b = b->next; }",
        "        t = t->next;",
        "    }",
        mut === "remainderLost" ? "    t->next = a;" : "    t->next = (a != NULL) ? a : b;",
        `    struct node *head = ${mut === "dummyReturned" ? "&dummy" : "dummy.next"};`,
      ];
  const dedupe = mut === "removesAll"
    ? [
        "    struct node d2, *prev = &d2, *cur = head;",
        "    d2.val = 0; d2.next = head;",
        "    while (cur != NULL) {",
        "        if (cur->next != NULL && cur->val == cur->next->val) {",
        "            int v = cur->val;",
        "            while (cur != NULL && cur->val == v) cur = cur->next;",
        "            prev->next = cur;",
        "        } else { prev = cur; cur = cur->next; }",
        "    }",
        "    head = d2.next;",
      ]
    : [
        "    struct node *p = head;",
        "    while (p != NULL && p->next != NULL) {",
        mut === "advanceAfterDelete"
          ? "        if (p->val == p->next->val) p->next = p->next->next;\n        p = p->next;"
          : "        if (p->val == p->next->val) p->next = p->next->next;\n        else p = p->next;",
        "    }",
      ];
  return [
    lang === "c" ? "#include <stdio.h>" : "#include <iostream>\n#include <cstddef>",
    "struct node { int val; struct node *next; };",
    `static struct node A[${NA}], B[${NB}];`,
    ...show,
    lang === "c" ? "int main(void) {" : "int main() {",
    `    int av[] = {${a.join(", ")}}, bv[] = {${b.join(", ")}};`,
    `    for (int i = 0; i < ${NA}; i++) { A[i].val = av[i]; A[i].next = (i + 1 < ${NA}) ? &A[i + 1] : NULL; }`,
    `    for (int i = 0; i < ${NB}; i++) { B[i].val = bv[i]; B[i].next = (i + 1 < ${NB}) ? &B[i + 1] : NULL; }`,
    ...merge,
    '    show("merged:", head);',
    ...dedupe,
    '    show("dedup:", head);',
    "    return 0;",
    "}",
  ].join("\n");
}

function java(a: number[], b: number[], mut: Mut): string {
  const merge = mut === "concatenated"
    ? ["        A[A.length - 1].next = B[0];", "        Node head = A[0];"]
    : [
        "        Node dummy = new Node(0), t = dummy, a = A[0], b = B[0];",
        "        while (a != null && b != null) {",
        "            if (a.val <= b.val) { t.next = a; a = a.next; }",
        "            else { t.next = b; b = b.next; }",
        "            t = t.next;",
        "        }",
        mut === "remainderLost" ? "        t.next = a;" : "        t.next = (a != null) ? a : b;",
        `        Node head = ${mut === "dummyReturned" ? "dummy" : "dummy.next"};`,
      ];
  const dedupe = mut === "removesAll"
    ? [
        "        Node d2 = new Node(0), prev = d2, cur = head;",
        "        d2.next = head;",
        "        while (cur != null) {",
        "            if (cur.next != null && cur.val == cur.next.val) {",
        "                int v = cur.val;",
        "                while (cur != null && cur.val == v) cur = cur.next;",
        "                prev.next = cur;",
        "            } else { prev = cur; cur = cur.next; }",
        "        }",
        "        head = d2.next;",
      ]
    : [
        "        Node p = head;",
        "        while (p != null && p.next != null) {",
        mut === "advanceAfterDelete"
          ? "            if (p.val == p.next.val) p.next = p.next.next;\n            p = p.next;"
          : "            if (p.val == p.next.val) p.next = p.next.next;\n            else p = p.next;",
        "        }",
      ];
  return [
    "public class Main {",
    "    static class Node { int val; Node next; Node(int v) { val = v; } }",
    "    static Node[] build(int[] v) { Node[] n = new Node[v.length]; for (int i = 0; i < v.length; i++) n[i] = new Node(v[i]); for (int i = 0; i + 1 < v.length; i++) n[i].next = n[i + 1]; return n; }",
    "    static void show(String label, Node p) { StringBuilder s = new StringBuilder(label); for (; p != null; p = p.next) s.append(' ').append(p.val); System.out.println(s); }",
    "    public static void main(String[] args) {",
    `        Node[] A = build(new int[]{${a.join(", ")}});`,
    `        Node[] B = build(new int[]{${b.join(", ")}});`,
    ...merge,
    '        show("merged:", head);',
    ...dedupe,
    '        show("dedup:", head);',
    "    }",
    "}",
  ].join("\n");
}

function python(a: number[], b: number[], mut: Mut): string {
  const merge = mut === "concatenated"
    ? ["A[-1].next = B[0]", "head = A[0]"]
    : [
        "dummy = Node(0)",
        "t, a, b = dummy, A[0], B[0]",
        "while a is not None and b is not None:",
        "    if a.val <= b.val:",
        "        t.next, a = a, a.next",
        "    else:",
        "        t.next, b = b, b.next",
        "    t = t.next",
        mut === "remainderLost" ? "t.next = a" : "t.next = a if a is not None else b",
        `head = ${mut === "dummyReturned" ? "dummy" : "dummy.next"}`,
      ];
  const dedupe = mut === "removesAll"
    ? [
        "d2 = Node(0)",
        "d2.next = head",
        "prev, cur = d2, head",
        "while cur is not None:",
        "    if cur.next is not None and cur.val == cur.next.val:",
        "        v = cur.val",
        "        while cur is not None and cur.val == v:",
        "            cur = cur.next",
        "        prev.next = cur",
        "    else:",
        "        prev, cur = cur, cur.next",
        "head = d2.next",
      ]
    : [
        "p = head",
        "while p is not None and p.next is not None:",
        "    if p.val == p.next.val:",
        "        p.next = p.next.next",
        ...(mut === "advanceAfterDelete" ? ["    p = p.next"] : ["    else:", "        p = p.next"]),
      ];
  return [
    "class Node:",
    "    def __init__(self, val):",
    "        self.val, self.next = val, None",
    "def build(vals):",
    "    nodes = [Node(v) for v in vals]",
    "    for x, y in zip(nodes, nodes[1:]):",
    "        x.next = y",
    "    return nodes",
    "def show(label, p):",
    "    out = []",
    "    while p is not None:",
    "        out.append(p.val)",
    "        p = p.next",
    "    print(label, *out)",
    `A = build([${a.join(", ")}])`,
    `B = build([${b.join(", ")}])`,
    ...merge,
    'show("merged:", head)',
    ...dedupe,
    'show("dedup:", head)',
  ].join("\n");
}

function program(lang: Lang, a: number[], b: number[], mut: Mut): string {
  return lang === "python" ? python(a, b, mut) : lang === "java" ? java(a, b, mut) : cFamily(lang, a, b, mut);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-ll-merge-dedupe",
  version: "1",
  nodeIds: ["ds.ll.merge-dedupe"],
  type: "output",
  subconcepts: ["merge-sorted-lists", "dummy-head", "remove-duplicates-sorted"],
  languages: LANGS,
  seeds: 100,
  generate(seed) {
    const r = prng(seed + 7373);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const na = { easy: 4, medium: 5, hard: 6, exam_plus: 6 }[difficulty];
    const nb = { easy: 3, medium: 4, hard: 5, exam_plus: 6 }[difficulty];
    const vals = r.shuffle(Array.from({ length: 20 }, (_, i) => i + 1));
    const x = vals[0];
    const a = [x, x, ...vals.slice(1, na - 1)].sort((p, q) => p - q);
    // B shares x with A and may share one more value (a second, shorter duplicate run).
    const bRest = r.shuffle(vals.slice(1, 14)).slice(0, nb - 2);
    const big = r.int(Math.max(...a) + 1, Math.max(...a) + 6); // B holds the leftover tail
    const b = [x, ...bRest, big].sort((p, q) => p - q);
    if (new Set(b).size !== b.length) return null;
    if (a[0] === x && b[0] === x) return null; // keep the triple away from the very front
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, a, b, null);
      lineTags[l] = tagLines(code[l]!, [["dummy", "dummy-head"], ["<= b", "merge-sorted-lists"], ["<= b.val", "merge-sorted-lists"], ["a : b", "merge-sorted-lists"], ["a if a is not None else b", "merge-sorted-lists"], ["p.next = p.next.next", "remove-duplicates-sorted"], ["p->next = p->next->next", "remove-duplicates-sorted"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, a, b, mm)]));
    return {
      params: { a, b },
      stem: `Two sorted lists A = ${a.join(" → ")} and B = ${b.join(" → ")} are merged using a dummy head node. Duplicates are then removed from the merged list so that one copy of each value remains. What is printed?`,
      difficulty,
      watchedVars: ["t", "a", "b", "p"],
      code,
      lineTags,
      mutations: [
        { tag: "merge-remainder-lost", whyWrong: "This output attaches only A's leftover after the loop. B still has nodes when A runs out, so they must be attached too.", code: mut("remainderLost") },
        { tag: "dummy-returned", whyWrong: "This output starts from the dummy node itself, so its placeholder 0 appears at the front. The merged list begins at dummy.next.", code: mut("dummyReturned") },
        { tag: "merge-concatenated", whyWrong: "This output just appends B after A. Merging compares the front nodes at each step so the result stays sorted.", code: mut("concatenated") },
        { tag: "dedup-advance-after-delete", whyWrong: `This output moves p forward right after unlinking a copy, so in the run of three ${x}s one extra copy survives. Stay on p after an unlink.`, code: mut("advanceAfterDelete") },
        { tag: "dedup-removes-all", whyWrong: "This output deletes every copy of a repeated value. Removing duplicates keeps one copy of each value.", code: mut("removesAll") },
      ],
      explain: (answer) => `Merge by repeatedly linking the smaller front node after the tail, then attach whatever remains (here from B); the result starts at dummy.next. For de-duplication, unlink p.next while it equals p, and only move p when the next value differs. Output:\n${answer}`,
    };
  },
};
