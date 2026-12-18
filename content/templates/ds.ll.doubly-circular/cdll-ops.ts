/**
 * Output questions on a circular doubly linked list: build it from an array, delete one node (fix both
 * neighbours), insert a new value after another node (four pointer updates), then walk one full lap forward
 * (next) and one full lap backward (prev) starting from a given node, stopping when the walk returns to it.
 * Wrong options are executed mutations: the successor's prev pointer not updated on insertion (the backward walk
 * skips the new node), the backward walk printed in forward order, and the start node printed again at the end.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type P = { vals: number[]; di: number; ai: number; v: number; si: number };
type Mut = null | "prevMissing" | "backwardSame" | "startTwice";

function cFamily(lang: "c" | "cpp", p: P, mut: Mut): string {
  const N = p.vals.length;
  const put = (x: string) => (lang === "c" ? `printf(" %d", ${x});` : `std::cout << " " << ${x};`);
  const lab = (s: string) => (lang === "c" ? `printf("${s}");` : `std::cout << "${s}";`);
  const nl = lang === "c" ? 'printf("\\n");' : "std::cout << std::endl;";
  const tail = mut === "startTwice" ? " " + put("s->val") : "";
  return [
    lang === "c" ? "#include <stdio.h>" : "#include <iostream>",
    "struct node { int val; struct node *prev, *next; };",
    `static struct node P[${N + 1}];`,
    lang === "c" ? "int main(void) {" : "int main() {",
    `    int vals[] = {${p.vals.join(", ")}};`,
    `    for (int i = 0; i < ${N}; i++) {`,
    "        P[i].val = vals[i];",
    `        P[i].next = &P[(i + 1) % ${N}];`,
    `        P[i].prev = &P[(i + ${N - 1}) % ${N}];`,
    "    }",
    `    struct node *x = &P[${p.di}];`,
    "    x->prev->next = x->next;",
    "    x->next->prev = x->prev;",
    `    struct node *a = &P[${p.ai}], *nw = &P[${N}];`,
    `    nw->val = ${p.v};`,
    "    nw->prev = a;",
    "    nw->next = a->next;",
    ...(mut === "prevMissing" ? [] : ["    a->next->prev = nw;"]),
    "    a->next = nw;",
    `    struct node *s = &P[${p.si}], *q = s;`,
    "    " + lab("fwd:"),
    `    do { ${put("q->val")} q = q->next; } while (q != s);${tail}`,
    "    " + nl,
    "    q = s;",
    "    " + lab("bwd:"),
    `    do { ${put("q->val")} q = q->${mut === "backwardSame" ? "next" : "prev"}; } while (q != s);${tail}`,
    "    " + nl,
    "    return 0;",
    "}",
  ].join("\n");
}

function java(p: P, mut: Mut): string {
  const N = p.vals.length;
  const tail = mut === "startTwice" ? " sb.append(' ').append(s.val);" : "";
  return [
    "public class Main {",
    "    static class Node { int val; Node prev, next; Node(int v) { val = v; } }",
    "    public static void main(String[] args) {",
    `        int[] vals = {${p.vals.join(", ")}};`,
    `        Node[] P = new Node[${N}];`,
    `        for (int i = 0; i < ${N}; i++) P[i] = new Node(vals[i]);`,
    `        for (int i = 0; i < ${N}; i++) { P[i].next = P[(i + 1) % ${N}]; P[i].prev = P[(i + ${N - 1}) % ${N}]; }`,
    `        Node x = P[${p.di}];`,
    "        x.prev.next = x.next;",
    "        x.next.prev = x.prev;",
    `        Node a = P[${p.ai}], nw = new Node(${p.v});`,
    "        nw.prev = a;",
    "        nw.next = a.next;",
    ...(mut === "prevMissing" ? [] : ["        a.next.prev = nw;"]),
    "        a.next = nw;",
    `        Node s = P[${p.si}], q = s;`,
    '        StringBuilder sb = new StringBuilder("fwd:");',
    `        do { sb.append(' ').append(q.val); q = q.next; } while (q != s);${tail}`,
    "        System.out.println(sb);",
    '        sb = new StringBuilder("bwd:");',
    "        q = s;",
    `        do { sb.append(' ').append(q.val); q = q.${mut === "backwardSame" ? "next" : "prev"}; } while (q != s);${tail}`,
    "        System.out.println(sb);",
    "    }",
    "}",
  ].join("\n");
}

function python(p: P, mut: Mut): string {
  const N = p.vals.length;
  const walk = (label: string, dir: string) => [
    `out, q = ["${label}"], s`,
    "while True:",
    "    out.append(str(q.val))",
    `    q = q.${dir}`,
    "    if q is s:",
    "        break",
    ...(mut === "startTwice" ? ["out.append(str(s.val))"] : []),
    'print(" ".join(out))',
  ];
  return [
    "class Node:",
    "    def __init__(self, val):",
    "        self.val, self.prev, self.next = val, None, None",
    `vals = [${p.vals.join(", ")}]`,
    "P = [Node(v) for v in vals]",
    `for i in range(${N}):`,
    `    P[i].next = P[(i + 1) % ${N}]`,
    `    P[i].prev = P[(i - 1) % ${N}]`,
    `x = P[${p.di}]`,
    "x.prev.next = x.next",
    "x.next.prev = x.prev",
    `a, nw = P[${p.ai}], Node(${p.v})`,
    "nw.prev = a",
    "nw.next = a.next",
    ...(mut === "prevMissing" ? [] : ["a.next.prev = nw"]),
    "a.next = nw",
    `s = P[${p.si}]`,
    ...walk("fwd:", "next"),
    ...walk("bwd:", mut === "backwardSame" ? "next" : "prev"),
  ].join("\n");
}

function program(lang: Lang, p: P, mut: Mut): string {
  return lang === "python" ? python(p, mut) : lang === "java" ? java(p, mut) : cFamily(lang, p, mut);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-cdll-ops",
  version: "1",
  nodeIds: ["ds.ll.doubly-circular"],
  type: "output",
  subconcepts: ["dll-prev-next-update", "dll-delete", "circular-last-to-head", "circular-traversal-stop"],
  languages: LANGS,
  seeds: 200,
  generate(seed) {
    const r = prng(seed + 9595);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const n = { easy: 5, medium: 6, hard: 7, exam_plus: 8 }[difficulty];
    const pool = r.shuffle(Array.from({ length: 50 }, (_, i) => i + 1));
    const vals = pool.slice(0, n), v = pool[n];
    const di = r.int(0, n - 1);
    const ai = r.int(0, n - 1);
    const si = r.int(0, n - 1);
    if (ai === di || si === di) return null;
    if ((difficulty === "hard" || difficulty === "exam_plus") && (di !== 0 && di !== n - 1)) return null; // wrap-around deletion at the harder levels
    const p: P = { vals, di, ai, v, si };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["% " + n, "circular-last-to-head"], ["x->prev->next", "dll-delete"], ["x.prev.next", "dll-delete"], ["next->prev = nw", "dll-prev-next-update"], ["next.prev = nw", "dll-prev-next-update"], ["while (q != s)", "circular-traversal-stop"], ["if q is s", "circular-traversal-stop"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, p, mm)]));
    return {
      params: p,
      stem: `A circular doubly linked list holds ${vals.join(" ⇄ ")} (the last node links back to the first). The node holding ${vals[di]} is deleted, then ${v} is inserted after the node holding ${vals[ai]}. Starting at the node holding ${vals[si]}, one full lap is printed forward (next) and one backward (prev). What is printed?`,
      difficulty,
      watchedVars: ["q", "s"],
      code,
      lineTags,
      mutations: [
        { tag: "dll-prev-missing", whyWrong: `This output comes from an insertion that never set the old successor's prev to the new node. The backward walk then skips ${v}. All four links must be updated.`, code: mut("prevMissing") },
        { tag: "dll-backward-same", whyWrong: "This output prints the backward lap in forward order. Following prev pointers from the start visits the nodes in reverse.", code: mut("backwardSame") },
        { tag: "circular-stop-wrong", whyWrong: "This output prints the start node again at the end of each lap. The walk stops as soon as it returns to the start, without printing it a second time.", code: mut("startTwice") },
      ],
      explain: (answer) => `Deleting a node joins its two neighbours in both directions. Inserting after a sets nw.prev, nw.next, then the old successor's prev, then a.next. A circular lap starts at the given node and stops when it comes back round, so forward and backward visit the same nodes in opposite orders. Output:\n${answer}`,
    };
  },
};
