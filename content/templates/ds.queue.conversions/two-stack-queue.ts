/**
 * Output questions on a queue built from two stacks: enqueue pushes onto IN; dequeue pops from OUT, first moving
 * every element from IN to OUT only when OUT is empty. The program prints the dequeued values and the total
 * number of element moves between the stacks.
 * Wrong options are executed mutations: popping straight from IN (a stack), moving IN to OUT on every dequeue even
 * when OUT is not empty (newer elements jump ahead), and counting each move twice (pop + push).
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "noTransfer" | "alwaysTransfer" | "doubleCount";
type P = { ops: number[] }; // > 0 enqueue, 0 dequeue

function program(lang: Lang, p: P, m: Mut): string {
  const inc = m === "doubleCount" ? 2 : 1;
  if (lang === "python") {
    const deq = m === "noTransfer"
      ? ["        out.append(ins.pop())"]
      : [`        if ${m === "alwaysTransfer" ? "True" : "not outs"}:`, "            while ins:", "                outs.append(ins.pop())", `                moves += ${inc}`, "        out.append(outs.pop())"];
    return [
      `ops = [${p.ops.join(", ")}]`,
      "ins, outs, out, moves = [], [], [], 0",
      "for op in ops:",
      "    if op > 0:",
      "        ins.append(op)",
      "    else:",
      ...deq,
      'print(" ".join(map(str, out)), "moves=" + str(moves))',
    ].join("\n");
  }
  const java = lang === "java";
  const push = (s: string, x: string) => (java ? `${s}.push(${x})` : `${s}.push(${x})`);
  const pop = (s: string) => (java ? `${s}.pop()` : `pop(${s})`);
  const deq = m === "noTransfer"
    ? `${java ? "out.add" : "out.push_back"}(${pop("ins")});`
    : `if (${m === "alwaysTransfer" ? "true" : "outs.empty()".replace("empty", java ? "isEmpty" : "empty")}) while (!ins.${java ? "isEmpty" : "empty"}()) { ${push("outs", pop("ins"))}; moves += ${inc}; } ${java ? "out.add" : "out.push_back"}(${pop("outs")});`;
  const lines = [
    java ? `int[] ops = {${p.ops.join(", ")}};` : `std::vector<int> ops = {${p.ops.join(", ")}};`,
    java ? "Deque<Integer> ins = new ArrayDeque<>(), outs = new ArrayDeque<>();" : "std::stack<int> ins, outs;",
    java ? "List<Integer> out = new ArrayList<>();" : "std::vector<int> out;",
    "int moves = 0;",
    `for (int op : ops) { if (op > 0) ${push("ins", "op")}; else { ${deq} } }`,
    java ? "StringBuilder s = new StringBuilder();" : "std::string s;",
    `for (int x : out) ${java ? 's.append(x).append(" ");' : 's += std::to_string(x) + " ";'}`,
    java ? 'System.out.println(s + "moves=" + moves);' : 'std::cout << s << "moves=" << moves << std::endl;',
  ];
  const helper = java ? "" : "int pop(std::stack<int> &s) { int x = s.top(); s.pop(); return x; }";
  return java ? javaProg(lines, "", "import java.util.ArrayDeque;\nimport java.util.ArrayList;\nimport java.util.Deque;\nimport java.util.List;") : cppProg(lines, helper, "#include <iostream>\n#include <stack>\n#include <string>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-two-stack-queue",
  version: "1",
  nodeIds: ["ds.queue.conversions"],
  type: "output",
  subconcepts: ["queue-two-stacks", "amortized-transfer"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 1873);
    const difficulty = difficultyOf(seed);
    const ops: number[] = [];
    let v = r.int(1, 4) * 10;
    const rounds = { easy: 2, medium: 2, hard: 3, exam_plus: 3 }[difficulty];
    let size = 0;
    for (let k = 0; k < rounds; k++) {
      const e = r.int(2, 3);
      for (let i = 0; i < e; i++) { ops.push(v++); size++; }
      const d = r.int(1, Math.min(2, size));
      for (let i = 0; i < d; i++) { ops.push(0); size--; }
    }
    while (size > 1) { ops.push(0); size--; }
    const p: P = { ops };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["ins.append(op)", "queue-two-stacks"], ["ins.push(op)", "queue-two-stacks"], ["not outs", "amortized-transfer"], ["outs.isEmpty()", "amortized-transfer"], ["outs.empty()", "amortized-transfer"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `A queue is built from two stacks IN and OUT. Enqueue pushes onto IN; dequeue pops OUT, first moving everything from IN to OUT only if OUT is empty. Operations: ${ops.map((o) => (o > 0 ? `enq ${o}` : "deq")).join(", ")}. The program prints the dequeued values and the number of elements moved between the stacks. What is printed?`,
      difficulty,
      watchedVars: ["ins", "outs", "moves"],
      code,
      lineTags,
      mutations: [
        { tag: "queue-lifo-confused", whyWrong: "This output pops straight from IN, which returns the newest element (stack order). Moving IN to OUT reverses it into queue order.", code: mut("noTransfer") },
        { tag: "transfer-when-nonempty", whyWrong: "This output moves IN onto OUT even when OUT still has elements, so newer values land on top of older ones and leave first. Transfer only when OUT is empty.", code: mut("alwaysTransfer") },
        { tag: "amortized-move-count", whyWrong: "This count adds 2 per transferred element (a pop and a push). The program counts each element moved from IN to OUT once.", code: mut("doubleCount") },
      ],
      explain: (answer) => `Elements leave in arrival order; each element is moved from IN to OUT at most once, when OUT runs empty. Output: ${answer}`,
    };
  },
};
