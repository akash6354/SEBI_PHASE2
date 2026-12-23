/**
 * Output questions on a stack built on ONE queue: push(x) enqueues x and then rotates the other size − 1 elements
 * from the front to the back, so x ends up at the front; pop dequeues the front. The program prints the popped
 * values and the rotations performed. Wrong options are executed mutations: no rotation (behaves as a queue),
 * rotating `size` times (x goes back to the end), and rotating before enqueueing.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "noRotate" | "rotateAll" | "rotateFirst";
type P = { ops: number[] }; // > 0 push, 0 pop

function program(lang: Lang, p: P, m: Mut): string {
  const times = m === "rotateAll" ? "len(q)" : "len(q) - 1";
  if (lang === "python") {
    const push = m === "noRotate"
      ? ["        q.append(op)"]
      : m === "rotateFirst"
        ? ["        for _ in range(len(q)):", "            q.append(q.popleft())", "            rot += 1", "        q.append(op)"]
        : ["        q.append(op)", `        for _ in range(${times}):`, "            q.append(q.popleft())", "            rot += 1"];
    return ["from collections import deque", "", `ops = [${p.ops.join(", ")}]`, "q, out, rot = deque(), [], 0", "for op in ops:", "    if op > 0:", ...push, "    else:", "        out.append(q.popleft())", 'print(",".join(map(str, out)), "rot=" + str(rot))'].join("\n");
  }
  const java = lang === "java";
  const size = java ? "q.size()" : "(int) q.size()";
  const add = (x: string) => (java ? `q.addLast(${x});` : `q.push_back(${x});`);
  const take = java ? "q.pollFirst()" : "front(q)";
  const rot = (n: string) => `for (int k = 0; k < ${n}; k++) { ${add(take)} rot++; }`;
  const push = m === "noRotate" ? add("op") : m === "rotateFirst" ? `${rot(size)} ${add("op")}` : `${add("op")} ${rot(m === "rotateAll" ? size : `${size} - 1`)}`;
  const lines = [
    java ? `int[] ops = {${p.ops.join(", ")}};` : `std::vector<int> ops = {${p.ops.join(", ")}};`,
    java ? "ArrayDeque<Integer> q = new ArrayDeque<>();" : "std::deque<int> q;",
    java ? "StringBuilder out = new StringBuilder();" : "std::string out;",
    "int rot = 0;",
    `for (int op : ops) { if (op > 0) { ${push} } else { int v = ${take}; ${java ? 'out.append(out.length() > 0 ? "," : "").append(v);' : 'out += (out.empty() ? "" : ",") + std::to_string(v);'} } }`,
    java ? 'System.out.println(out + " rot=" + rot);' : 'std::cout << out << " rot=" << rot << std::endl;',
  ];
  const helper = "int front(std::deque<int> &d) { int x = d.front(); d.pop_front(); return x; }";
  return java ? javaProg(lines, "", "import java.util.ArrayDeque;") : cppProg(lines, helper, "#include <deque>\n#include <iostream>\n#include <string>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-one-queue-stack",
  version: "1",
  nodeIds: ["ds.queue.conversions"],
  type: "output",
  subconcepts: ["stack-one-queue-rotate", "stack-two-queues"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 1031);
    const difficulty = difficultyOf(seed);
    const ops: number[] = [];
    let size = 0, v = r.int(1, 5) * 10;
    const n = { easy: 5, medium: 6, hard: 7, exam_plus: 8 }[difficulty];
    for (let i = 0; i < n; i++) { if (size >= 2 && r.chance(0.4)) { ops.push(0); size--; } else { ops.push(v++); size++; } }
    if (!ops.includes(0)) ops.push(0);
    const p: P = { ops };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["len(q) - 1", "stack-one-queue-rotate"], ["size() - 1", "stack-one-queue-rotate"], ["rot", "stack-two-queues"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `A stack is built on one queue: push(x) enqueues x and then moves the other size − 1 elements from the front to the back; pop dequeues the front. Operations: ${ops.map((o) => (o > 0 ? `push ${o}` : "pop")).join(", ")}. The program prints the popped values and the number of element moves. What is printed?`,
      difficulty,
      watchedVars: ["q", "rot"],
      code,
      lineTags,
      mutations: [
        { tag: "queue-lifo-confused", whyWrong: "This output never rotates, so the structure behaves as a plain queue (oldest first). The rotation brings the newest element to the front.", code: mut("noRotate") },
        { tag: "stack-rotation-wrong", whyWrong: "This output rotates size times, which also moves the new element back to the end. Only the size − 1 OLDER elements are moved behind it.", code: mut("rotateAll") },
        { tag: "stack-rotation-timing", whyWrong: "This output rotates before enqueueing, which just cycles the old elements and leaves the new one at the back.", code: mut("rotateFirst") },
      ],
      explain: (answer) => `After each push the newest element is at the front, so pops come out in LIFO order; a push onto k elements costs k moves. Output: ${answer}`,
    };
  },
};
