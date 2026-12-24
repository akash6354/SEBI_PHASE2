/**
 * Trace questions on opposite-end two pointers in a sorted array: every pair summing to t is collected (both
 * pointers move after a match) and the loop steps are counted. The array holds t/2 exactly once in the middle,
 * plus one small and one large value that pair with nothing. Wrong options are executed mutations: stopping at
 * the first match, letting the pointers meet (pairing t/2 with itself), and counting only the matching steps.
 */
import { javaProg, programTemplate } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type P = { a: number[]; t: number };

function program(lang: Lang, p: P, mut: string | null): string {
  const cond = mut === "cross" ? "l <= r" : "l < r";
  if (lang === "python") {
    return [
      `a = [${p.a.join(", ")}]`,
      `t = ${p.t}`,
      "l, r = 0, len(a) - 1",
      "pairs = []",
      "steps = 0",
      `while ${cond}:`,
      ...(mut === "countMatches" ? [] : ["    steps += 1"]),
      "    s = a[l] + a[r]",
      "    if s == t:",
      ...(mut === "countMatches" ? ["        steps += 1"] : []),
      '        pairs.append(str(a[l]) + "+" + str(a[r]))',
      ...(mut === "stopEarly" ? ["        break"] : ["        l += 1", "        r -= 1"]),
      "    elif s < t:",
      "        l += 1",
      "    else:",
      "        r -= 1",
      'print(" ".join(pairs), steps)',
    ].join("\n");
  }
  return javaProg([
    `int[] a = {${p.a.join(", ")}};`,
    `int t = ${p.t};`,
    "int l = 0, r = a.length - 1, steps = 0;",
    "StringBuilder pairs = new StringBuilder();",
    `while (${cond}) {`,
    ...(mut === "countMatches" ? [] : ["    steps++;"]),
    "    int s = a[l] + a[r];",
    "    if (s == t) {",
    ...(mut === "countMatches" ? ["        steps++;"] : []),
    '        pairs.append(pairs.length() > 0 ? " " : "").append(a[l]).append("+").append(a[r]);',
    ...(mut === "stopEarly" ? ["        break;"] : ["        l++;", "        r--;"]),
    "    } else if (s < t) {",
    "        l++;",
    "    } else {",
    "        r--;",
    "    }",
    "}",
    'System.out.println(pairs + " " + steps);',
  ]);
}

export const template = programTemplate<P>({
  id: "tpl-pair-sum-trace",
  nodeIds: ["ds.array.two-pointers"],
  type: "trace",
  subconcepts: ["two-pointer-opposite-ends", "pair-sum-sorted"],
  languages: ["java", "python"],
  salt: 2083,
  build(r, difficulty) {
    const k = { easy: 2, medium: 2, hard: 3, exam_plus: 4 }[difficulty];
    const half = r.int(10, 30);
    const t = 2 * half;
    const lows = r.shuffle(Array.from({ length: half - 2 }, (_, i) => i + 2)).slice(0, k).sort((x, y) => x - y);
    const small = 1;
    const big = t + r.int(1, 9);
    const a = [small, ...lows, half, ...lows.map((x) => t - x).reverse(), big];
    if (new Set(a).size !== a.length || small + big <= t) return null;
    return { a, t };
  },
  program,
  stem: (p) => `a = [${p.a.join(", ")}] is sorted and t = ${p.t}. Two pointers start at both ends; on a match the pair is recorded and both move, otherwise the smaller sum moves l and the larger moves r, while l < r. The program prints the pairs and the number of loop steps. What is printed?`,
  watchedVars: ["l", "r", "steps"],
  lineTags: [["s == t", "pair-sum-sorted"], ["l < r", "two-pointer-opposite-ends"]],
  mutations: () => [
    { mut: "stopEarly", tag: "pair-sum-stop-early", whyWrong: "This output stops at the first matching pair. All pairs are wanted, so after a match both pointers move on." },
    { mut: "cross", tag: "two-pointer-cross", whyWrong: "This output lets l and r meet, pairing the middle element with itself. The loop runs only while l < r." },
    { mut: "countMatches", tag: "two-pointer-count-wrong", whyWrong: "This output counts only the steps that found a pair. Every iteration moves at least one pointer and is a step." },
  ],
  explain: (p, answer) => `The extremes are skipped first (${p.a[0]} + ${p.a[p.a.length - 1]} > ${p.t} moves r; then the small value moves l), after which every step is a match until the pointers meet at ${p.t / 2}. Output: ${answer}`,
});
