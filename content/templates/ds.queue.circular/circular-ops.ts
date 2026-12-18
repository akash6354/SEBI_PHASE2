/**
 * Output questions on an array circular queue (one slot kept empty: full when (rear + 1) % N == front, empty
 * when front == rear). A sequence of enqueues (positive values) and dequeues (-1) runs; the program logs each
 * dequeued value and each rejected operation, then prints front, rear and size = (rear − front + N) % N.
 * Wrong options are executed mutations: linear (non-wrapping) queue, all N slots usable, full/empty tests
 * confused, size computed as rear − front.
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "linear" | "capN" | "fullEmpty" | "countNeg";

function cLike(lang: Lang, N: number, ops: number[], mut: Mut): string {
  const ind = lang === "java" ? "        " : "    ";
  const out = (s: string, v?: string) =>
    lang === "c" ? (v ? `printf("%sd%d", sep, ${v}); sep = " ";` : `printf("%s${s}", sep); sep = " ";`)
      : lang === "cpp" ? (v ? `std::cout << sep << "d" << ${v}; sep = " ";` : `std::cout << sep << "${s}"; sep = " ";`)
        : (v ? `System.out.print(sep + "d" + ${v}); sep = " ";` : `System.out.print(sep + "${s}"); sep = " ";`);
  const fullTest = mut === "linear" ? `rear == ${N}` : mut === "capN" ? `count == ${N}` : mut === "fullEmpty" ? "front == rear" : `(rear + 1) % ${N} == front`;
  const emptyTest = mut === "capN" ? "count == 0" : "front == rear";
  const adv = (v: string) => (mut === "linear" ? `${v}++;` : `${v} = (${v} + 1) % ${N};`);
  const size = mut === "capN" ? "count" : mut === "countNeg" ? "rear - front" : `(rear - front + ${N}) % ${N}`;
  const final = lang === "c" ? `printf("\\nfront=%d rear=%d size=%d\\n", front, rear, ${size});`
    : lang === "cpp" ? `std::cout << "\\nfront=" << front << " rear=" << rear << " size=" << (${size}) << std::endl;`
      : `System.out.println("\\nfront=" + front + " rear=" + rear + " size=" + (${size}));`;
  const body = [
    lang === "java" ? `int[] q = new int[${N}];` : `int q[${N}] = {0};`,
    lang === "java" ? `int[] ops = {${ops.join(", ")}};` : `int ops[] = {${ops.join(", ")}};`,
    `int front = 0, rear = 0${mut === "capN" ? ", count = 0" : ""};`,
    lang === "c" ? 'const char *sep = "";' : lang === "cpp" ? 'const char *sep = "";' : 'String sep = "";',
    `for (int k = 0; k < ${ops.length}; k++) {`,
    "    if (ops[k] > 0) {",
    `        if (${fullTest}) { ${out("full")} }`,
    `        else { q[rear] = ops[k]; ${adv("rear")}${mut === "capN" ? " count++;" : ""} }`,
    "    } else {",
    `        if (${emptyTest}) { ${out("empty")} }`,
    `        else { ${out("", "q[front]")} ${adv("front")}${mut === "capN" ? " count--;" : ""} }`,
    "    }",
    "}",
    final,
  ].map((x) => ind + x).join("\n");
  return lang === "c" ? C_MAIN(body) : lang === "cpp" ? CPP_MAIN(body) : JAVA_MAIN(body);
}

function python(N: number, ops: number[], mut: Mut): string {
  const fullTest = mut === "linear" ? `rear == ${N}` : mut === "capN" ? `count == ${N}` : mut === "fullEmpty" ? "front == rear" : `(rear + 1) % ${N} == front`;
  const emptyTest = mut === "capN" ? "count == 0" : "front == rear";
  const adv = (v: string) => (mut === "linear" ? `${v} += 1` : `${v} = (${v} + 1) % ${N}`);
  const size = mut === "capN" ? "count" : mut === "countNeg" ? "rear - front" : `(rear - front + ${N}) % ${N}`;
  return [
    `q = [0] * ${N}`,
    `front = rear = ${mut === "capN" ? "count = " : ""}0`,
    "log = []",
    `for x in [${ops.join(", ")}]:`,
    "    if x > 0:",
    `        if ${fullTest}:`,
    "            log.append(\"full\")",
    "        else:",
    "            q[rear] = x",
    `            ${adv("rear")}`,
    ...(mut === "capN" ? ["            count += 1"] : []),
    "    else:",
    `        if ${emptyTest}:`,
    "            log.append(\"empty\")",
    "        else:",
    "            log.append(\"d\" + str(q[front]))",
    `            ${adv("front")}`,
    ...(mut === "capN" ? ["            count -= 1"] : []),
    "print(\" \".join(log))",
    `print(f"front={front} rear={rear} size={${size}}")`,
  ].join("\n");
}

function program(lang: Lang, N: number, ops: number[], mut: Mut): string {
  return lang === "python" ? python(N, ops, mut) : cLike(lang, N, ops, mut);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-circular-queue-ops",
  version: "1",
  nodeIds: ["ds.queue.circular"],
  type: "output",
  subconcepts: ["circular-rear-modulo", "circular-front-modulo", "circular-full-condition", "circular-empty-condition", "circular-count", "circular-one-slot-wasted"],
  languages: LANGS,
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 3141);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const N = { easy: 4, medium: 5, hard: 5, exam_plus: 6 }[difficulty];
    // Fill to the limit (+ one rejected attempt), drain a few, refill so rear wraps around.
    const ops: number[] = [];
    let v = r.int(2, 9);
    const nextVal = () => (v += r.int(1, 4));
    for (let i = 0; i < N; i++) ops.push(nextVal());
    const drain = r.int(2, N - 1);
    for (let i = 0; i < drain; i++) ops.push(-1);
    const refill = r.int(1, drain);
    for (let i = 0; i < refill; i++) ops.push(nextVal());
    if (difficulty === "hard" || difficulty === "exam_plus") {
      const more = r.int(1, 3);
      for (let i = 0; i < more; i++) ops.push(r.chance(0.5) ? -1 : nextVal());
    }
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, N, ops, null);
      lineTags[l] = tagLines(code[l]!, [["(rear + 1) %", "circular-full-condition"], ["front == rear", "circular-empty-condition"], ["rear = (rear + 1)", "circular-rear-modulo"], ["front = (front + 1)", "circular-front-modulo"], ["(rear - front +", "circular-count"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, N, ops, mm)]));
    const opsText = ops.map((x) => (x > 0 ? `enq ${x}` : "deq")).join(", ");
    return {
      params: { N, ops },
      stem: `A circular queue in an array of size ${N} keeps one slot empty (full when (rear + 1) % ${N} == front; empty when front == rear). Operations: ${opsText}. The program logs dN for each dequeued value and full/empty for each rejected operation, then front, rear and size. What is printed?`,
      difficulty,
      watchedVars: ["front", "rear"],
      code,
      lineTags,
      mutations: [
        { tag: "linear-queue-false-full", whyWrong: "This output never wraps around: rear and front only move forward, so the queue reports full once rear reaches the end even though dequeued slots are free.", code: mut("linear") },
        { tag: "circular-capacity-n", whyWrong: `This output lets all ${N} slots fill. With the one-empty-slot rule an array of size ${N} holds at most ${N - 1} elements.`, code: mut("capN") },
        { tag: "circular-full-empty-confused", whyWrong: "This output uses front == rear as the FULL test. front == rear means EMPTY; full is (rear + 1) % N == front.", code: mut("fullEmpty") },
        { tag: "circular-count-negative", whyWrong: "This output computes size as rear − front, which goes negative after rear wraps around. Use (rear − front + N) % N.", code: mut("countNeg") },
      ],
      explain: (answer) => `Enqueue writes at rear then rear = (rear + 1) % ${N}, rejected when (rear + 1) % ${N} == front. Dequeue reads at front then front = (front + 1) % ${N}, rejected when front == rear. Size = (rear − front + ${N}) % ${N}. Output:\n${answer}`,
    };
  },
};
