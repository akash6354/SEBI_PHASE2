/**
 * Output questions on a linear array queue of capacity N with front and rear indices: enqueue writes at rear
 * (refusing when rear == N, even if dequeues freed slots at the front — "false overflow"), dequeue reads at front.
 * A sequence of operations runs; the program prints the dequeued values and how many enqueues were refused.
 * Wrong options are executed mutations: removing from the rear (stack behaviour), wrapping rear round to 0
 * (a circular queue), and testing "full" as rear == N - 1.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "lifo" | "wrap" | "fullEarly";
type P = { N: number; ops: number[] }; // value > 0 = enqueue value, 0 = dequeue

function program(lang: Lang, p: P, m: Mut): string {
  const full = m === "wrap" ? "count == N" : m === "fullEarly" ? "rear == N - 1" : "rear == N";
  if (lang === "python") {
    const enq = m === "wrap" ? ["        q[rear] = op", "        rear = (rear + 1) % N", "        count += 1"] : ["        q[rear] = op", "        rear += 1", "        count += 1"];
    const deq = m === "lifo" ? ["        rear -= 1", "        out.append(q[rear])", "        count -= 1"] : m === "wrap" ? ["        out.append(q[front])", "        front = (front + 1) % N", "        count -= 1"] : ["        out.append(q[front])", "        front += 1", "        count -= 1"];
    return [
      `N, ops = ${p.N}, [${p.ops.join(", ")}]`,
      "q = [0] * N",
      "front = rear = count = refused = 0",
      "out = []",
      "for op in ops:",
      "    if op > 0:",
      `        if ${full}:`,
      "            refused += 1",
      "            continue",
      ...enq,
      "    elif count > 0:",
      ...deq,
      'print(" ".join(map(str, out)), "refused=" + str(refused))',
    ].join("\n");
  }
  const java = lang === "java";
  const enq = m === "wrap" ? "q[rear] = op; rear = (rear + 1) % N; count++;" : "q[rear] = op; rear++; count++;";
  const deq = m === "lifo" ? "rear--; out.add(q[rear]); count--;" : m === "wrap" ? "out.add(q[front]); front = (front + 1) % N; count--;" : "out.add(q[front]); front++; count--;";
  const lines = [
    `int N = ${p.N};`,
    java ? `int[] ops = {${p.ops.join(", ")}};` : `std::vector<int> ops = {${p.ops.join(", ")}};`,
    java ? "int[] q = new int[N];" : "std::vector<int> q(N, 0);",
    "int front = 0, rear = 0, count = 0, refused = 0;",
    ...(m === "lifo" && !java ? ["(void)front; // the stack-like mutant never reads front"] : []),
    java ? "List<Integer> out = new ArrayList<>();" : "std::vector<int> out;",
    `for (int op : ops) { if (op > 0) { if (${full}) { refused++; continue; } ${enq} } else if (count > 0) { ${java ? deq : deq.replace(/out\.add/g, "out.push_back")} } }`,
    java ? "StringBuilder s = new StringBuilder();" : "std::string s;",
    `for (int x : out) ${java ? 's.append(x).append(" ");' : 's += std::to_string(x) + " ";'}`,
    java ? 'System.out.println(s + "refused=" + refused);' : 'std::cout << s << "refused=" << refused << std::endl;',
  ];
  return java ? javaProg(lines, "", "import java.util.ArrayList;\nimport java.util.List;") : cppProg(lines, "", "#include <iostream>\n#include <string>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-array-queue",
  version: "1",
  nodeIds: ["ds.queue.linear"],
  type: "output",
  subconcepts: ["queue-fifo", "enqueue-rear", "dequeue-front", "linear-queue-false-overflow", "queue-empty-full"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 4421);
    const difficulty = difficultyOf(seed);
    const N = { easy: 3, medium: 4, hard: 4, exam_plus: 5 }[difficulty];
    const ops: number[] = [];
    let v = r.int(1, 5) * 10;
    // fill, drain a little, then enqueue again so false overflow appears
    for (let i = 0; i < N; i++) ops.push(v++);
    for (let i = 0; i < r.int(1, 2); i++) ops.push(0);
    for (let i = 0; i < r.int(2, 3); i++) ops.push(v++);
    for (let i = 0; i < r.int(1, 3); i++) ops.push(0);
    const p: P = { N, ops };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["rear == N", "linear-queue-false-overflow"], ["q[rear] = op", "enqueue-rear"], ["q[front]", "dequeue-front"], ["count > 0", "queue-empty-full"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    const desc = ops.map((o) => (o > 0 ? `enq ${o}` : "deq")).join(", ");
    return {
      params: p,
      stem: `A linear array queue has capacity ${N}: enqueue writes at rear and refuses when rear == ${N}; dequeue reads at front (skipped when empty). Operations: ${desc}. The program prints the dequeued values and how many enqueues were refused. What is printed?`,
      difficulty,
      watchedVars: ["front", "rear", "count"],
      code,
      lineTags,
      mutations: [
        { tag: "queue-lifo-confused", whyWrong: "This output removes the newest element first, like a stack. A queue is FIFO: dequeue returns the oldest.", code: mut("lifo") },
        { tag: "queue-false-overflow-missed", whyWrong: "This output reuses the slots freed at the front by wrapping round. A LINEAR queue never moves rear back, so once rear reaches the end it refuses even with free slots (false overflow).", code: mut("wrap") },
        { tag: "queue-empty-full-misread", whyWrong: `This output reports full at rear == ${N - 1}, one slot early. The array has indices 0..${N - 1}; it is full only when rear == ${N}.`, code: mut("fullEarly") },
      ],
      explain: (answer) => `Elements leave in arrival order. rear only grows, so after it reaches ${N} later enqueues are refused even though dequeues freed slots. Output: ${answer}`,
    };
  },
};
