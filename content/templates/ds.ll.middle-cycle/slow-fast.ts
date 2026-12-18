/**
 * Output questions on slow/fast pointer techniques:
 *   middle of an even-length list (slow and fast both start at head → the SECOND middle),
 *   k-th node from the end (advance a lead pointer k steps, then move both until the lead runs off),
 *   start of a cycle with Floyd's method (find the meeting point, reset one pointer to head, move both one step).
 * Lists are built from arrays (C/C++ use static node pools). Wrong options are executed mutations: fast started
 * one node ahead (first middle), the lead advanced k − 1 steps, the meeting point reported as the cycle start.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type P = { a: number[]; k: number; b: number[]; c: number };
type Mut = null | "firstMiddle" | "nthOff" | "meetAsStart";

function cFamily(lang: "c" | "cpp", p: P, mut: Mut): string {
  const NA = p.a.length, NB = p.b.length;
  const pr = lang === "c"
    ? 'printf("middle=%d kth=%d start=%d\\n", mid, kth, start);'
    : 'std::cout << "middle=" << mid << " kth=" << kth << " start=" << start << std::endl;';
  return [
    lang === "c" ? "#include <stdio.h>" : "#include <iostream>\n#include <cstddef>",
    "struct node { int val; struct node *next; };",
    `static struct node A[${NA}], B[${NB}];`,
    lang === "c" ? "int main(void) {" : "int main() {",
    `    int av[] = {${p.a.join(", ")}}, bv[] = {${p.b.join(", ")}};`,
    `    for (int i = 0; i < ${NA}; i++) { A[i].val = av[i]; A[i].next = (i + 1 < ${NA}) ? &A[i + 1] : NULL; }`,
    `    for (int i = 0; i < ${NB}; i++) { B[i].val = bv[i]; B[i].next = (i + 1 < ${NB}) ? &B[i + 1] : &B[${p.c}]; }`,
    `    struct node *s = &A[0], *f = ${mut === "firstMiddle" ? "A[0].next" : "&A[0]"};`,
    "    while (f != NULL && f->next != NULL) { s = s->next; f = f->next->next; }",
    "    int mid = s->val;",
    "    struct node *lag = &A[0], *lead = &A[0];",
    `    for (int i = 0; i < ${mut === "nthOff" ? p.k - 1 : p.k}; i++) lead = lead->next;`,
    "    while (lead != NULL) { lag = lag->next; lead = lead->next; }",
    "    int kth = lag->val;",
    "    s = &B[0]; f = &B[0];",
    "    do { s = s->next; f = f->next->next; } while (s != f);",
    ...(mut === "meetAsStart" ? ["    int start = s->val;"] : ["    s = &B[0];", "    while (s != f) { s = s->next; f = f->next; }", "    int start = s->val;"]),
    "    " + pr,
    "    return 0;",
    "}",
  ].join("\n");
}

function java(p: P, mut: Mut): string {
  return [
    "public class Main {",
    "    static class Node { int val; Node next; Node(int v) { val = v; } }",
    "    static Node[] build(int[] v) { Node[] n = new Node[v.length]; for (int i = 0; i < v.length; i++) n[i] = new Node(v[i]); for (int i = 0; i + 1 < v.length; i++) n[i].next = n[i + 1]; return n; }",
    "    public static void main(String[] args) {",
    `        Node[] A = build(new int[]{${p.a.join(", ")}});`,
    `        Node[] B = build(new int[]{${p.b.join(", ")}});`,
    `        B[B.length - 1].next = B[${p.c}];`,
    `        Node s = A[0], f = ${mut === "firstMiddle" ? "A[0].next" : "A[0]"};`,
    "        while (f != null && f.next != null) { s = s.next; f = f.next.next; }",
    "        int mid = s.val;",
    "        Node lag = A[0], lead = A[0];",
    `        for (int i = 0; i < ${mut === "nthOff" ? p.k - 1 : p.k}; i++) lead = lead.next;`,
    "        while (lead != null) { lag = lag.next; lead = lead.next; }",
    "        int kth = lag.val;",
    "        s = B[0]; f = B[0];",
    "        do { s = s.next; f = f.next.next; } while (s != f);",
    ...(mut === "meetAsStart" ? ["        int start = s.val;"] : ["        s = B[0];", "        while (s != f) { s = s.next; f = f.next; }", "        int start = s.val;"]),
    '        System.out.println("middle=" + mid + " kth=" + kth + " start=" + start);',
    "    }",
    "}",
  ].join("\n");
}

function python(p: P, mut: Mut): string {
  return [
    "class Node:",
    "    def __init__(self, val):",
    "        self.val, self.next = val, None",
    "def build(vals):",
    "    nodes = [Node(v) for v in vals]",
    "    for x, y in zip(nodes, nodes[1:]):",
    "        x.next = y",
    "    return nodes",
    `A = build([${p.a.join(", ")}])`,
    `B = build([${p.b.join(", ")}])`,
    `B[-1].next = B[${p.c}]`,
    `s, f = A[0], ${mut === "firstMiddle" ? "A[0].next" : "A[0]"}`,
    "while f is not None and f.next is not None:",
    "    s, f = s.next, f.next.next",
    "mid = s.val",
    "lag = lead = A[0]",
    `for _ in range(${mut === "nthOff" ? p.k - 1 : p.k}):`,
    "    lead = lead.next",
    "while lead is not None:",
    "    lag, lead = lag.next, lead.next",
    "kth = lag.val",
    "s = f = B[0]",
    "while True:",
    "    s, f = s.next, f.next.next",
    "    if s is f:",
    "        break",
    ...(mut === "meetAsStart" ? [] : ["s = B[0]", "while s is not f:", "    s, f = s.next, f.next"]),
    "start = s.val",
    'print(f"middle={mid} kth={kth} start={start}")',
  ].join("\n");
}

function program(lang: Lang, p: P, mut: Mut): string {
  return lang === "python" ? python(p, mut) : lang === "java" ? java(p, mut) : cFamily(lang, p, mut);
}

function meetIndex(nb: number, c: number): number {
  const next = (i: number) => (i + 1 < nb ? i + 1 : c);
  let s = 0, f = 0;
  do { s = next(s); f = next(next(f)); } while (s !== f);
  return s;
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-slow-fast",
  version: "1",
  nodeIds: ["ds.ll.middle-cycle"],
  type: "output",
  subconcepts: ["slow-fast-pointers", "find-middle", "nth-from-end", "floyd-cycle-detection", "cycle-start"],
  languages: LANGS,
  seeds: 100,
  generate(seed) {
    const r = prng(seed + 6262);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const na = { easy: 6, medium: 8, hard: 8, exam_plus: 10 }[difficulty];
    const nb = { easy: 6, medium: 7, hard: 8, exam_plus: 9 }[difficulty];
    const pool = r.shuffle(Array.from({ length: 60 }, (_, i) => i + 1));
    const a = pool.slice(0, na), b = pool.slice(na, na + nb);
    const k = r.int(2, na - 2);
    if (k === na / 2) return null; // the k-th from the end would be the middle node itself
    const c = r.int(1, nb - 3);
    if (meetIndex(nb, c) === c) return null; // the meeting point must differ from the cycle start
    const p: P = { a, k, b, c };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["f->next->next", "slow-fast-pointers"], ["f.next.next", "slow-fast-pointers"], ["int mid", "find-middle"], ["mid = s.val", "find-middle"], ["lead", "nth-from-end"], ["while (s != f)", "cycle-start"], ["while s is not f", "cycle-start"], ["do {", "floyd-cycle-detection"], ["while True", "floyd-cycle-detection"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, p, mm)]));
    return {
      params: p,
      stem: `List A = ${a.join(" → ")} (even length). List B = ${b.join(" → ")} with the last node linked back to the node holding ${b[c]}. The program finds A's middle with slow/fast pointers starting at the head, the ${k}th node from the end of A, and the start of B's cycle (Floyd). What is printed?`,
      difficulty,
      watchedVars: ["s", "f", "lead", "lag"],
      code,
      lineTags,
      mutations: [
        { tag: "middle-even-choice", whyWrong: "This output starts fast one node ahead, which stops at the FIRST of the two middles. With both pointers starting at the head, an even-length list yields the second middle.", code: mut("firstMiddle") },
        { tag: "nth-from-end-off-by-one", whyWrong: `This output advances the lead only ${k - 1} steps, so it lands one node too far from the end. The lead must start exactly ${k} nodes ahead.`, code: mut("nthOff") },
        { tag: "cycle-start-meeting", whyWrong: "This output reports where slow and fast meet. The meeting point is generally not the cycle start; reset one pointer to the head and move both one step at a time to find the start.", code: mut("meetAsStart") },
      ],
      explain: (answer) => "Slow moves one step and fast two: in an even-length list slow stops at the second middle. For the k-th from the end, keep the lead exactly k nodes ahead. In Floyd's method, after slow and fast meet, a pointer from the head and one from the meeting point, each moving one step, meet at the cycle start. Output: " + answer,
    };
  },
};
