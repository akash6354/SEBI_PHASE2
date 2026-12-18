/**
 * Output questions on tracing pointer assignments in a singly linked list with two aliasing pointers p and q:
 *   p walks a steps; q = p (alias); q->val = K (visible through p); q = q->next (only q moves);
 *   p->next = q->next (unlink q's node); then q's node is moved to the FRONT (variant A) or to just after the
 *   head (variant B). The list is printed from head, at most 8 nodes (so a mistaken cycle still prints).
 * Wrong options are executed mutations: the write and the move swapped (trace order), the write treated as
 * affecting a copy, p moving together with q, and head overwritten before the old head is saved.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type P = { vals: number[]; a: number; K: number; variant: "front" | "after" };
type Mut = null | "order" | "copy" | "together" | "lost";

/** Steps written with "->"; translated per language. */
function steps(p: P, mut: Mut): string[] {
  const write = "q->val = " + p.K;
  const move = mut === "together" ? "q = q->next; p = p->next" : "q = q->next";
  const s: string[] = ["q = p"];
  if (mut === "order") s.push(move, write);
  else if (mut === "copy") s.push(move);
  else s.push(write, move);
  s.push("p->next = q->next");
  const relink = p.variant === "front" ? ["q->next = head", "head = q"] : ["q->next = head->next", "head->next = q"];
  if (mut === "lost") relink.reverse();
  s.push(...relink);
  return s;
}

function cFamily(lang: "c" | "cpp", p: P, mut: Mut): string {
  const N = p.vals.length;
  const body = steps(p, mut).flatMap((x) => x.split("; ").map((y) => "    " + y + ";"));
  const pr = lang === "c" ? 'printf(i ? " %d" : "%d", t->val);' : 'std::cout << (i ? " " : "") << t->val;';
  return [
    lang === "c" ? "#include <stdio.h>" : "#include <iostream>\n#include <cstddef>",
    "struct node { int val; struct node *next; };",
    `static struct node L[${N}];`,
    lang === "c" ? "int main(void) {" : "int main() {",
    `    int vals[] = {${p.vals.join(", ")}};`,
    `    for (int i = 0; i < ${N}; i++) { L[i].val = vals[i]; L[i].next = (i + 1 < ${N}) ? &L[i + 1] : NULL; }`,
    "    struct node *head = &L[0], *p = head, *q;",
    `    for (int i = 0; i < ${p.a}; i++) p = p->next;`,
    ...body,
    "    struct node *t = head;",
    `    for (int i = 0; t != NULL && i < 8; i++) { ${pr} t = t->next; }`,
    lang === "c" ? '    printf("\\n");' : "    std::cout << std::endl;",
    "    return 0;",
    "}",
  ].join("\n");
}

function java(p: P, mut: Mut): string {
  const N = p.vals.length;
  const body = steps(p, mut).flatMap((x) => x.split("; ").map((y) => "        " + y.replace(/->/g, ".") + ";"));
  return [
    "public class Main {",
    "    static class Node { int val; Node next; Node(int v) { val = v; } }",
    "    public static void main(String[] args) {",
    `        int[] vals = {${p.vals.join(", ")}};`,
    `        Node[] L = new Node[${N}];`,
    `        for (int i = ${N - 1}; i >= 0; i--) { L[i] = new Node(vals[i]); if (i + 1 < ${N}) L[i].next = L[i + 1]; }`,
    "        Node head = L[0], p = head, q;",
    `        for (int i = 0; i < ${p.a}; i++) p = p.next;`,
    ...body,
    "        StringBuilder s = new StringBuilder();",
    "        Node t = head;",
    "        for (int i = 0; t != null && i < 8; i++) { if (i > 0) s.append(' '); s.append(t.val); t = t.next; }",
    "        System.out.println(s);",
    "    }",
    "}",
  ].join("\n");
}

function python(p: P, mut: Mut): string {
  const body = steps(p, mut).flatMap((x) => x.split("; ").map((y) => y.replace(/->/g, ".")));
  return [
    "class Node:",
    "    def __init__(self, val):",
    "        self.val, self.next = val, None",
    `L = [Node(v) for v in [${p.vals.join(", ")}]]`,
    "for x, y in zip(L, L[1:]):",
    "    x.next = y",
    "head = p = L[0]",
    `for _ in range(${p.a}):`,
    "    p = p.next",
    ...body,
    "out, t = [], head",
    "while t is not None and len(out) < 8:",
    "    out.append(str(t.val))",
    "    t = t.next",
    'print(" ".join(out))',
  ].join("\n");
}

function program(lang: Lang, p: P, mut: Mut): string {
  return lang === "python" ? python(p, mut) : lang === "java" ? java(p, mut) : cFamily(lang, p, mut);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-ll-alias-trace",
  version: "1",
  nodeIds: ["ds.ll.pointer-tracing"],
  type: "output",
  subconcepts: ["ll-trace-mutations", "ll-alias-pointers", "ll-lost-node", "ll-print-after-ops"],
  languages: LANGS,
  seeds: 200,
  generate(seed) {
    const r = prng(seed + 3131);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const n = { easy: 5, medium: 5, hard: 6, exam_plus: 6 }[difficulty];
    const variant = difficulty === "easy" || difficulty === "hard" ? "front" : "after";
    const pool = r.shuffle(Array.from({ length: 49 }, (_, i) => i + 1));
    const vals = pool.slice(0, n), K = 50 + pool[n];
    const a = r.int(variant === "after" ? 1 : 0, n - 3);
    const p: P = { vals, a, K, variant };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["q = p", "ll-alias-pointers"], [`val = ${K}`, "ll-alias-pointers"], ["p->next = q->next", "ll-trace-mutations"], ["p.next = q.next", "ll-trace-mutations"], ["q->next = head", "ll-lost-node"], ["q.next = head", "ll-lost-node"], ["i < 8", "ll-print-after-ops"], ["len(out) < 8", "ll-print-after-ops"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, p, mm)]));
    const where = variant === "front" ? "to the front of the list" : "to just after the head";
    return {
      params: p,
      stem: `The list ${vals.join(" → ")} is traced through the pointer assignments shown: p moves ${a} step${a === 1 ? "" : "s"}, q is made an alias of p, a value is written through q, q moves on, its node is unlinked and moved ${where}. The list is then printed from head (at most 8 values). What is printed?`,
      difficulty,
      watchedVars: ["p", "q", "head"],
      code,
      lineTags,
      mutations: [
        { tag: "ll-trace-order", whyWrong: `This output moves q before writing ${K}, so the value lands on the next node. Apply the assignments in the order written: q still points at p's node when ${K} is written.`, code: mut("order") },
        { tag: "alias-copy-assumed", whyWrong: `This output treats q as an independent copy, so the write of ${K} is lost. After q = p, both name the same node, and the change shows up in the list.`, code: mut("copy") },
        { tag: "alias-moves-together", whyWrong: "This output moves p along with q. Reassigning q does not move p; they are separate pointers that only happened to point at the same node.", code: mut("together") },
        { tag: "ll-lost-node", whyWrong: "This output relinks in the wrong order: the old link is overwritten before it is used, so q's node ends up pointing to itself and the rest of the list is lost.", code: mut("lost") },
      ],
      explain: (answer) => `After q = p both point to the same node, so writing ${K} through q changes the node p sees. q = q->next moves only q. p->next = q->next bypasses q's node, and the last two assignments link q's node back in ${where}, saving the existing link before overwriting it. Output: ${answer}`,
    };
  },
};
