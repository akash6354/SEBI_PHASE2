/**
 * Output questions on a sequence of deque operations at both ends (Python collections.deque, Java ArrayDeque,
 * C++ std::deque): F x = push at the front, B x = push at the back, f = pop the front, b = pop the back. The
 * program prints the popped values and the final contents front to back. Wrong options are executed mutations:
 * the two ends swapped, every pop taken from the front (a queue), and every pop taken from the back (a stack).
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "swapEnds" | "popFront" | "popBack";
type Op = ["F" | "B", number] | ["f" | "b"];
type P = { ops: Op[] };

function program(lang: Lang, p: P, m: Mut): string {
  const map = (o: string) => (m === "swapEnds" ? ({ F: "B", B: "F", f: "b", b: "f" } as Record<string, string>)[o] : m === "popFront" && o === "b" ? "f" : m === "popBack" && o === "f" ? "b" : o);
  const ops = p.ops.map((o) => [map(o[0]), o[1]] as [string, number | undefined]);
  if (lang === "python") {
    const st = ops.map(([o, v]) => (o === "F" ? `d.appendleft(${v})` : o === "B" ? `d.append(${v})` : o === "f" ? "out.append(d.popleft())" : "out.append(d.pop())"));
    return ["from collections import deque", "", "d, out = deque(), []", ...st, 'print(",".join(map(str, out)), "|", ",".join(map(str, d)))'].join("\n");
  }
  const java = lang === "java";
  const st = ops.map(([o, v]) => (java
    ? (o === "F" ? `d.addFirst(${v});` : o === "B" ? `d.addLast(${v});` : o === "f" ? "out.add(d.pollFirst());" : "out.add(d.pollLast());")
    : (o === "F" ? `d.push_front(${v});` : o === "B" ? `d.push_back(${v});` : o === "f" ? "out.push_back(d.front()); d.pop_front();" : "out.push_back(d.back()); d.pop_back();")));
  const lines = java
    ? ["Deque<Integer> d = new ArrayDeque<>();", "List<Integer> out = new ArrayList<>();", ...st, "StringBuilder a = new StringBuilder(), b = new StringBuilder();", 'for (int x : out) a.append(a.length() > 0 ? "," : "").append(x);', 'for (int x : d) b.append(b.length() > 0 ? "," : "").append(x);', 'System.out.println(a + " | " + b);']
    : ["std::deque<int> d;", "std::vector<int> out;", ...st, "std::string a, b;", 'for (int x : out) a += (a.empty() ? "" : ",") + std::to_string(x);', 'for (int x : d) b += (b.empty() ? "" : ",") + std::to_string(x);', 'std::cout << a << " | " << b << std::endl;'];
  return java ? javaProg(lines, "", "import java.util.ArrayDeque;\nimport java.util.ArrayList;\nimport java.util.Deque;\nimport java.util.List;") : cppProg(lines, "", "#include <deque>\n#include <iostream>\n#include <string>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-deque-ops",
  version: "1",
  nodeIds: ["ds.queue.deque"],
  type: "output",
  subconcepts: ["deque-both-ends", "deque-lang-apis"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 2969);
    const difficulty = difficultyOf(seed);
    const ops: Op[] = [];
    let size = 0, v = r.int(1, 5) * 10;
    const n = { easy: 6, medium: 7, hard: 8, exam_plus: 10 }[difficulty];
    for (let i = 0; i < n; i++) {
      if (size >= 2 && r.chance(0.45)) { ops.push([r.pick(["f", "b"])]); size--; } else { ops.push([r.pick(["F", "B"]), v++]); size++; }
    }
    if (!ops.some((o) => o[0] === "f") || !ops.some((o) => o[0] === "b") || !ops.some((o) => o[0] === "F")) return null;
    const p: P = { ops };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["appendleft", "deque-both-ends"], ["addFirst", "deque-both-ends"], ["push_front", "deque-both-ends"], ["deque()", "deque-lang-apis"], ["ArrayDeque", "deque-lang-apis"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `A deque starts empty. Operations (F x = push front, B x = push back, f = pop front, b = pop back): ${ops.map((o) => o.join(" ")).join(", ")}. The program prints the popped values, then "|", then the deque from front to back. What is printed?`,
      difficulty,
      watchedVars: ["d", "out"],
      code,
      lineTags,
      mutations: [
        { tag: "deque-end-confused", whyWrong: "This output swaps the front and the back. appendleft/addFirst/push_front add at the FRONT; popleft/pollFirst/pop_front remove from the front.", code: mut("swapEnds") },
        { tag: "queue-lifo-confused", whyWrong: "This output takes every pop from the front, as in a plain queue. A deque removes from whichever end the operation names.", code: mut("popFront") },
        { tag: "deque-stack-assumed", whyWrong: "This output takes every pop from the back, as in a stack. Front pops remove the element at the front.", code: mut("popBack") },
      ],
      explain: (answer) => `Track both ends: front pushes go before the current first element, back pushes after the last. Output: ${answer}`,
    };
  },
};
