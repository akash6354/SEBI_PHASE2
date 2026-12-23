/**
 * Output questions on Python slicing with negative indices and steps: s[-a:] (the last a characters),
 * s[b:e:st] (every st-th character from b, stopping before e) and s[e:b:-1] (from e walking left, stopping
 * before b). Wrong options are executed mutations: -a read as an end bound, the step ignored, the stop index
 * included, and the negative-step slice read as "s[b:e] reversed".
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { MEDIUM_SEEDS, difficultyOf } from "@/lib/templates/kit";

type Mut = null | "negEnd" | "stepIgnored" | "endIncl" | "revRange";
type P = { s: string; a: number; b: number; e: number; st: number };

function program(x: P, m: Mut): string {
  const e1 = m === "negEnd" ? `s[-${x.a}:-1]` : `s[-${x.a}:]`;
  const e2 = m === "stepIgnored" ? `s[${x.b}:${x.e}]` : m === "endIncl" ? `s[${x.b}:${x.e + 1}:${x.st}]` : `s[${x.b}:${x.e}:${x.st}]`;
  const e3 = m === "revRange" ? `s[${x.b}:${x.e}][::-1]` : `s[${x.e}:${x.b}:-1]`;
  return [`s = "${x.s}"`, `print(${e1}, ${e2}, ${e3}, sep="|")`].join("\n");
}

export const template: Template = {
  id: "tpl-py-neg-slices",
  version: "1",
  nodeIds: ["str.index.substrings"],
  type: "output",
  subconcepts: ["python-slice-bounds", "python-negative-index", "python-negative-step"],
  languages: ["python"],
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 2711);
    const difficulty = difficultyOf(seed);
    const n = { easy: 8, medium: 9, hard: 10, exam_plus: 11 }[difficulty];
    const s = r.shuffle([..."abcdefghijkmnpqrstuvwxyz"]).slice(0, n).join("");
    const a = r.int(2, 4);
    const b = r.int(0, 2), e = r.int(b + 4, n - 1);
    const st = difficulty === "easy" ? 2 : r.int(2, 3);
    const x: P = { s, a, b, e, st };
    const code = { python: program(x, null) };
    const lineTags = { python: tagLines(code.python, [["print", "python-negative-step"]]) };
    const mut = (m: Mut) => ({ python: program(x, m) });
    return {
      params: x,
      stem: `s = "${s}". What does print(s[-${a}:], s[${b}:${e}:${st}], s[${e}:${b}:-1], sep="|") show?`,
      difficulty,
      watchedVars: ["s"],
      code,
      lineTags,
      mutations: [
        { tag: "negative-index-misread", whyWrong: `This output stops before the last character. s[-${a}:] runs from len(s) - ${a} to the end.`, code: mut("negEnd") },
        { tag: "slice-step-misread", whyWrong: `This output ignores the step ${st}. s[${b}:${e}:${st}] takes every ${st}${st === 2 ? "nd" : "rd"} character from index ${b}.`, code: mut("stepIgnored") },
        { tag: "substring-end-inclusive", whyWrong: `This output lets the stepped slice reach index ${e}. A slice stops BEFORE its end index.`, code: mut("endIncl") },
        { tag: "negative-step-bounds", whyWrong: `This output reverses s[${b}:${e}]. s[${e}:${b}:-1] starts AT index ${e} and stops before ${b}.`, code: mut("revRange") },
      ],
      explain: (answer) => `Indices of "${s}" run 0..${n - 1}; -${a} means ${n - a}. A slice includes its start and stops before its end; with step -1 it walks left from the start. Output: ${answer}`,
    };
  },
};
