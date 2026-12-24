/**
 * Trace questions on the Boyer–Moore majority vote: the candidate and count after every element, then a
 * verification pass (the arrays generated here have NO strict majority). Wrong options are executed mutations:
 * a new candidate adopted with count 0, the candidate replaced by every different value, and the verification
 * skipped.
 */
import { javaProg, programTemplate } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type P = { a: number[] };

function program(lang: Lang, p: P, mut: string | null): string {
  const adopt = mut === "resetZero" ? "0" : "1";
  if (lang === "python") {
    return [
      `a = [${p.a.join(", ")}]`,
      "cand, cnt = None, 0",
      "trace = []",
      "for x in a:",
      "    if cnt == 0:",
      `        cand, cnt = x, ${adopt}`,
      "    elif x == cand:",
      "        cnt += 1",
      "    else:",
      mut === "lastWins" ? "        cand, cnt = x, 1" : "        cnt -= 1",
      '    trace.append(str(cand) + ":" + str(cnt))',
      mut === "noVerify" ? 'ok = "majority"' : 'ok = "majority" if a.count(cand) > len(a) // 2 else "none"',
      'print(" ".join(trace), ok)',
    ].join("\n");
  }
  return javaProg([
    `int[] a = {${p.a.join(", ")}};`,
    "int cand = 0, cnt = 0;",
    "StringBuilder trace = new StringBuilder();",
    "for (int x : a) {",
    `    if (cnt == 0) { cand = x; cnt = ${adopt}; }`,
    "    else if (x == cand) cnt++;",
    mut === "lastWins" ? "    else { cand = x; cnt = 1; }" : "    else cnt--;",
    '    trace.append(trace.length() > 0 ? " " : "").append(cand).append(":").append(cnt);',
    "}",
    "int seen = 0;",
    "for (int x : a) if (x == cand) seen++;",
    mut === "noVerify" ? 'String ok = seen >= 0 ? "majority" : "none";' : 'String ok = seen > a.length / 2 ? "majority" : "none";',
    'System.out.println(trace + " " + ok);',
  ]);
}

export const template = programTemplate<P>({
  id: "tpl-boyer-moore-vote",
  nodeIds: ["ds.array.frequency"],
  type: "trace",
  subconcepts: ["majority-element"],
  languages: ["java", "python"],
  salt: 9461,
  build(r, difficulty) {
    const n = { easy: 6, medium: 7, hard: 8, exam_plus: 9 }[difficulty];
    const vals = r.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3);
    const a = Array.from({ length: n }, () => r.pick(vals));
    const counts = vals.map((v) => a.filter((x) => x === v).length);
    if (Math.max(...counts) > Math.floor(n / 2) || Math.max(...counts) < 2) return null;
    return { a };
  },
  program,
  stem: (p) => `The Boyer–Moore vote runs on [${p.a.join(", ")}]: when count is 0 the current value becomes the candidate with count 1; an equal value adds 1, a different one subtracts 1. The program prints candidate:count after each element, then "majority" if the candidate occurs more than n/2 times, else "none". What is printed?`,
  watchedVars: ["cand", "cnt"],
  lineTags: [["cnt == 0", "majority-element"]],
  mutations: () => [
    { mut: "resetZero", tag: "bm-count-reset-wrong", whyWrong: "This output adopts a new candidate with count 0. The candidate has just been seen once, so its count starts at 1." },
    { mut: "lastWins", tag: "majority-last-element", whyWrong: "This output switches the candidate whenever a different value appears. A different value only decrements the count; the candidate changes only when the count is 0." },
    { mut: "noVerify", tag: "majority-verify-skipped", whyWrong: "This output reports the final candidate as a majority. The vote only finds a CANDIDATE; a second pass must check that it occurs more than n/2 times." },
  ],
  explain: (_p, answer) => `Pairs of different values cancel; the survivor is only a candidate. Here no value occurs more than n/2 times, so the verification pass rejects it. Output: ${answer}`,
});
