/**
 * Output questions on basic singly linked list operations, in sequence:
 *   build the list by inserting each array value at the HEAD (so the list is the array reversed),
 *   insert v at 0-based position k (walk k − 1 steps, then link after that node),
 *   delete every node holding x (first the head run, then by looking at p.next, staying put after an unlink),
 *   search for the first node holding y and report its 0-based index.
 * The list is constructed so that x is at the head, x appears twice in a row elsewhere, and y appears twice.
 * Wrong options are executed mutations (each checked to differ): building by appending, walking k steps, never
 * deleting at the head, advancing after an unlink, reporting the last match.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type P = { arr: number[]; k: number; v: number; x: number; y: number };
type Mut = null | "append" | "posOff" | "headNot" | "advance" | "lastMatch";
const MUTS: Mut[] = ["append", "posOff", "headNot", "advance", "lastMatch"];

function simulate(p: P, mut: Mut): string {
  let L = mut === "append" ? [...p.arr] : [...p.arr].reverse();
  const pos = mut === "posOff" ? p.k + 1 : p.k;
  L = [...L.slice(0, pos), p.v, ...L.slice(pos)];
  let start = 0;
  if (mut !== "headNot") while (start < L.length && L[start] === p.x) start++;
  const out: number[] = start < L.length ? [L[start]] : [];
  // p walks the list; with "advance" it moves after every step, skipping the node right after an unlink
  let i = start + 1;
  while (i < L.length) {
    if (L[i] === p.x) { i++; if (mut === "advance" && i < L.length) { out.push(L[i]); i++; } }
    else { out.push(L[i]); i++; }
  }
  let idx = -1;
  out.forEach((val, j) => { if (val === p.y && (idx === -1 || mut === "lastMatch")) idx = j; });
  return `list: ${out.join(" ")}\nindex=${idx}`;
}

function cFamily(lang: "c" | "cpp", p: P, mut: Mut): string {
  const N = p.arr.length;
  const build = mut === "append"
    ? [
        "    struct node *tail = NULL;",
        `    for (int i = 0; i < ${N}; i++) {`,
        "        struct node *t = mk(arr[i], NULL);",
        "        if (head == NULL) head = t; else tail->next = t;",
        "        tail = t;",
        "    }",
      ]
    : [`    for (int i = 0; i < ${N}; i++) head = mk(arr[i], head);`];
  const show = lang === "c"
    ? ['    printf("list:");', '    for (p = head; p != NULL; p = p->next) printf(" %d", p->val);', '    printf("\\nindex=%d\\n", idx);']
    : ['    std::cout << "list:";', '    for (p = head; p != NULL; p = p->next) std::cout << " " << p->val;', '    std::cout << std::endl << "index=" << idx << std::endl;'];
  return [
    lang === "c" ? "#include <stdio.h>" : "#include <iostream>\n#include <cstddef>",
    "struct node { int val; struct node *next; };",
    `static struct node pool[${N + 1}];`,
    "static int used = 0;",
    "static struct node *mk(int v, struct node *nx) { struct node *t = &pool[used++]; t->val = v; t->next = nx; return t; }",
    lang === "c" ? "int main(void) {" : "int main() {",
    `    int arr[] = {${p.arr.join(", ")}};`,
    "    struct node *head = NULL, *p;",
    ...build,
    "    p = head;",
    `    for (int i = 0; i < ${mut === "posOff" ? p.k : p.k - 1}; i++) p = p->next;`,
    `    p->next = mk(${p.v}, p->next);`,
    ...(mut === "headNot" ? [] : [`    while (head != NULL && head->val == ${p.x}) head = head->next;`]),
    "    p = head;",
    "    while (p != NULL && p->next != NULL) {",
    mut === "advance"
      ? `        if (p->next->val == ${p.x}) p->next = p->next->next;\n        p = p->next;`
      : `        if (p->next->val == ${p.x}) p->next = p->next->next;\n        else p = p->next;`,
    "    }",
    "    int idx = -1, i = 0;",
    `    for (p = head; p != NULL; p = p->next, i++) if (p->val == ${p.y}) { idx = i;${mut === "lastMatch" ? "" : " break;"} }`,
    ...show,
    "    return 0;",
    "}",
  ].join("\n");
}

function java(p: P, mut: Mut): string {
  const build = mut === "append"
    ? ["        Node tail = null;", "        for (int a : arr) { Node t = new Node(a, null); if (head == null) head = t; else tail.next = t; tail = t; }"]
    : ["        for (int a : arr) head = new Node(a, head);"];
  return [
    "public class Main {",
    "    static class Node { int val; Node next; Node(int v, Node n) { val = v; next = n; } }",
    "    public static void main(String[] args) {",
    `        int[] arr = {${p.arr.join(", ")}};`,
    "        Node head = null, p;",
    ...build,
    "        p = head;",
    `        for (int i = 0; i < ${mut === "posOff" ? p.k : p.k - 1}; i++) p = p.next;`,
    `        p.next = new Node(${p.v}, p.next);`,
    ...(mut === "headNot" ? [] : [`        while (head != null && head.val == ${p.x}) head = head.next;`]),
    "        p = head;",
    "        while (p != null && p.next != null) {",
    mut === "advance"
      ? `            if (p.next.val == ${p.x}) p.next = p.next.next;\n            p = p.next;`
      : `            if (p.next.val == ${p.x}) p.next = p.next.next;\n            else p = p.next;`,
    "        }",
    "        int idx = -1, i = 0;",
    `        for (p = head; p != null; p = p.next, i++) if (p.val == ${p.y}) { idx = i;${mut === "lastMatch" ? "" : " break;"} }`,
    '        StringBuilder s = new StringBuilder("list:");',
    "        for (p = head; p != null; p = p.next) s.append(' ').append(p.val);",
    "        System.out.println(s);",
    '        System.out.println("index=" + idx);',
    "    }",
    "}",
  ].join("\n");
}

function python(p: P, mut: Mut): string {
  const build = mut === "append"
    ? ["tail = None", "for a in arr:", "    t = Node(a, None)", "    if head is None:", "        head = t", "    else:", "        tail.next = t", "    tail = t"]
    : ["for a in arr:", "    head = Node(a, head)"];
  return [
    "class Node:",
    "    def __init__(self, val, nxt):",
    "        self.val, self.next = val, nxt",
    `arr = [${p.arr.join(", ")}]`,
    "head = None",
    ...build,
    "p = head",
    `for _ in range(${mut === "posOff" ? p.k : p.k - 1}):`,
    "    p = p.next",
    `p.next = Node(${p.v}, p.next)`,
    ...(mut === "headNot" ? [] : [`while head is not None and head.val == ${p.x}:`, "    head = head.next"]),
    "p = head",
    "while p is not None and p.next is not None:",
    `    if p.next.val == ${p.x}:`,
    "        p.next = p.next.next",
    ...(mut === "advance" ? ["    p = p.next"] : ["    else:", "        p = p.next"]),
    "idx, i, p = -1, 0, head",
    "while p is not None:",
    `    if p.val == ${p.y}${mut === "lastMatch" ? "" : " and idx == -1"}:`,
    "        idx = i",
    "    p, i = p.next, i + 1",
    "out, p = [], head",
    "while p is not None:",
    "    out.append(str(p.val))",
    "    p = p.next",
    'print("list:", " ".join(out))',
    'print(f"index={idx}")',
  ].join("\n");
}

function program(lang: Lang, p: P, mut: Mut): string {
  return lang === "python" ? python(p, mut) : lang === "java" ? java(p, mut) : cFamily(lang, p, mut);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-ll-singly-ops",
  version: "1",
  nodeIds: ["ds.ll.singly"],
  type: "output",
  subconcepts: ["ll-insert-head", "ll-insert-position", "ll-delete-node", "ll-search", "ll-traversal-null-check"],
  languages: LANGS,
  seeds: 160,
  generate(seed) {
    const r = prng(seed + 4040);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const n = { easy: 6, medium: 7, hard: 8, exam_plus: 9 }[difficulty];
    const pool = r.shuffle(Array.from({ length: 40 }, (_, i) => i + 1));
    const [x, y, v] = pool;
    const fill = pool.slice(3);
    // L0 is the list after head insertion; arr is L0 reversed.
    const L0: number[] = new Array(n).fill(0);
    L0[0] = x;
    const pi = r.int(2, n - 2);
    L0[pi] = x; L0[pi + 1] = x;
    const free = r.shuffle(Array.from({ length: n }, (_, i) => i).filter((i) => L0[i] === 0));
    if (free.length < 3) return null;
    L0[free[0]] = y; L0[free[1]] = y;
    let f = 0;
    for (let i = 0; i < n; i++) if (L0[i] === 0) L0[i] = fill[f++];
    const p: P = { arr: [...L0].reverse(), k: r.int(1, n - 2), v, x, y };
    const right = simulate(p, null);
    const outs = new Set([right]);
    for (const m of MUTS) { const o = simulate(p, m); if (o === right) return null; outs.add(o); }
    if (outs.size < 5) return null;
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["head = mk(arr[i], head)", "ll-insert-head"], ["head = new Node(a, head)", "ll-insert-head"], ["head = Node(a, head)", "ll-insert-head"], [`p->next = mk(${v}`, "ll-insert-position"], [`p.next = new Node(${v}`, "ll-insert-position"], [`p.next = Node(${v}`, "ll-insert-position"], ["next->next", "ll-delete-node"], ["p.next = p.next.next", "ll-delete-node"], ["idx = i", "ll-search"], ["p->next != NULL", "ll-traversal-null-check"], ["p.next != null", "ll-traversal-null-check"], ["p.next is not None", "ll-traversal-null-check"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, p, mm)]));
    return {
      params: p,
      stem: `The values ${p.arr.join(", ")} are inserted one by one at the HEAD of an empty singly linked list. Then ${v} is inserted at 0-based position ${p.k}, every node holding ${x} is deleted, and the program searches for the first node holding ${y}. What is printed?`,
      difficulty,
      watchedVars: ["head", "p", "idx"],
      code,
      lineTags,
      mutations: [
        { tag: "ll-head-insert-order", whyWrong: "This output builds the list in array order. Inserting at the head puts each new value in front, so the list ends up in reverse order.", code: mut("append") },
        { tag: "ll-position-off-by-one", whyWrong: `This output walks ${p.k} steps before linking, putting ${v} at position ${p.k + 1}. To insert at position ${p.k}, stop at the node before it (${p.k - 1} steps).`, code: mut("posOff") },
        { tag: "ll-head-not-updated", whyWrong: `This output only checks p.next, so the ${x} at the head is never deleted. The head run must be removed by moving head itself.`, code: mut("headNot") },
        { tag: "ll-consecutive-delete-missed", whyWrong: `This output moves p forward right after unlinking, so the second of two consecutive ${x}s survives. Stay on p after an unlink.`, code: mut("advance") },
        { tag: "ll-search-wrong-occurrence", whyWrong: `This output reports the last ${y}. A linear search that stops at its first match returns the earlier index.`, code: mut("lastMatch") },
      ],
      explain: (answer) => `Head insertion reverses the array. To insert at position ${p.k}, walk ${p.k - 1} steps and link after that node. Delete the leading ${x}s by moving head, then unlink matching p.next nodes, staying put after each unlink. The search stops at the first ${y} (0-based). Output:\n${answer}`,
    };
  },
};
