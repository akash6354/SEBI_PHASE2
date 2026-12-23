/**
 * Output questions on round-robin scheduling with a queue: every process arrives at time 0 in order; the front
 * process runs for min(quantum, remaining), and if unfinished it rejoins the BACK of the queue. The program prints
 * the finishing order with finish times and the average turnaround (integer). Wrong options are executed
 * mutations: each process run to completion (FCFS), waiting time (finish − burst) reported instead of the finish
 * time, and the clock advanced by a full quantum even when less was needed.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "fcfs" | "waitTime" | "fullQuantum";
type P = { burst: number[]; q: number };

function program(lang: Lang, p: P, m: Mut): string {
  const q = m === "fcfs" ? "1000" : String(p.q);
  const run = m === "fullQuantum" ? "q" : "min(q, rem[i])";
  if (lang === "python") {
    return [
      "from collections import deque",
      "",
      `rem, q = [${p.burst.join(", ")}], ${q}`,
      ...(m === "waitTime" ? [`burst = [${p.burst.join(", ")}]`] : []),
      "names = \"" + "PQRSTU".slice(0, p.burst.length) + "\"",
      "dq, t, done, total = deque(range(len(rem))), 0, [], 0",
      "while dq:",
      "    i = dq.popleft()",
      `    used = ${run}`,
      "    t += used",
      "    rem[i] -= min(q, rem[i])",
      "    if rem[i] > 0:",
      "        dq.append(i)",
      "    else:",
      ...(m === "waitTime" ? ['        done.append(f"{names[i]}{t - burst[i]}")', "        total += t - burst[i]"] : ['        done.append(f"{names[i]}{t}")', "        total += t"]),
      'print(" ".join(done), "avg=" + str(total // len(rem)))',
    ].join("\n");
  }
  const java = lang === "java";
  const mn = java ? "Math.min" : "std::min";
  const lines = [
    java ? `int[] rem = {${p.burst.join(", ")}};` : `std::vector<int> rem = {${p.burst.join(", ")}};`,
    ...(m === "waitTime" ? [java ? `int[] burst = {${p.burst.join(", ")}};` : `std::vector<int> burst = {${p.burst.join(", ")}};`] : []),
    `int q = ${q}, t = 0, total = 0, n = ${p.burst.length};`,
    java ? `String names = "${"PQRSTU".slice(0, p.burst.length)}";` : `std::string names = "${"PQRSTU".slice(0, p.burst.length)}";`,
    java ? "ArrayDeque<Integer> dq = new ArrayDeque<>();" : "std::deque<int> dq;",
    `for (int i = 0; i < n; i++) dq.${java ? "addLast" : "push_back"}(i);`,
    java ? "StringBuilder done = new StringBuilder();" : "std::string done;",
    `while (!dq.${java ? "isEmpty" : "empty"}()) {`,
    `    int i = ${java ? "dq.pollFirst()" : "dq.front()"};${java ? "" : " dq.pop_front();"}`,
    `    t += ${run.replace("min", mn)};`,
    `    rem[i] -= ${mn}(q, rem[i]);`,
    `    if (rem[i] > 0) dq.${java ? "addLast" : "push_back"}(i);`,
    `    else { int f = t${m === "waitTime" ? " - burst[i]" : ""}; ${java ? 'done.append(done.length() > 0 ? " " : "").append(names.charAt(i)).append(f);' : 'done += (done.empty() ? "" : " ") + std::string(1, names[i]) + std::to_string(f);'} total += f; }`,
    "}",
    java ? 'System.out.println(done + " avg=" + (total / n));' : 'std::cout << done << " avg=" << total / n << std::endl;',
  ];
  return java ? javaProg(lines, "", "import java.util.ArrayDeque;") : cppProg(lines, "", "#include <algorithm>\n#include <deque>\n#include <iostream>\n#include <string>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-round-robin",
  version: "2",
  nodeIds: ["ds.queue.applications"],
  type: "output",
  subconcepts: ["round-robin", "buffer-producer-consumer"],
  languages: LANGS3,
  seeds: 64, // about three quarters of the instances separate all three mutants
  generate(seed) {
    const r = prng(seed + 8167);
    const difficulty = difficultyOf(seed);
    const n = { easy: 3, medium: 3, hard: 4, exam_plus: 5 }[difficulty];
    const q = r.int(2, 4);
    const burst = Array.from({ length: n }, () => r.int(1, 9));
    if (!burst.some((b) => b > q) || !burst.some((b) => b % q !== 0)) return null;
    const p: P = { burst, q };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["min(q, rem[i])", "round-robin"], ["dq.append(i)", "buffer-producer-consumer"], ["addLast(i)", "buffer-producer-consumer"], ["push_back(i)", "buffer-producer-consumer"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Round-robin scheduling with quantum ${q}: processes ${[..."PQRSTU".slice(0, n)].map((c, i) => `${c}(${burst[i]})`).join(", ")} all arrive at time 0 in that order. The front process runs for up to ${q} time units and, if unfinished, rejoins the back of the queue. The program prints each process with its finish time (in finishing order) and the average turnaround (integer division). What is printed?`,
      difficulty,
      watchedVars: ["t", "rem", "dq"],
      code,
      lineTags,
      mutations: [
        { tag: "rr-as-fcfs", whyWrong: "This output runs every process to completion in turn (first come, first served). Round robin preempts after the quantum.", code: mut("fcfs") },
        { tag: "rr-timeline-miscount", whyWrong: "This output reports each process's waiting time (finish − burst). With every arrival at time 0, the turnaround is the finish time itself.", code: mut("waitTime") },
        { tag: "rr-quantum-overrun", whyWrong: `This output advances the clock by a whole quantum even when a process needs less. A process that finishes early gives up the CPU right away.`, code: mut("fullQuantum") },
      ],
      explain: (answer) => `Each turn runs min(${q}, remaining); unfinished processes go to the back. Output: ${answer}`,
    };
  },
};
