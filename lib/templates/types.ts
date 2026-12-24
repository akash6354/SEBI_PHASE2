/**
 * Parametric question templates (SPEC §9.2). A template turns a seed into a program in several languages
 * plus MUTATED programs, one per misconception. The correct answer is never written: it is the output of
 * running the program in Piston. Each wrong option is the output of a mutated program, so it is a realistic
 * mistake and carries the misconception tag of the mutation that produced it.
 */
import type { Difficulty, Lang, QuestionType } from "@/lib/content/schemas";

export type Mutation = {
  /** Misconception tag (content/syllabus/misconceptions.yaml). */
  tag: string;
  /** Why the output of this mutated program is wrong, phrased for the learner. */
  whyWrong: string;
  /** The mutated program for each language (missing languages are skipped). */
  code: Partial<Record<Lang, string>>;
};

export type TemplateInstance = {
  params: Record<string, unknown>;
  stem: string;
  difficulty: Difficulty;
  watchedVars: string[];
  /** Program shown to the learner, per language. */
  code: Partial<Record<Lang, string>>;
  /** Program whose stdout IS the answer, when that differs from the shown program (trace questions). */
  answerCode?: Partial<Record<Lang, string>>;
  lineTags: Partial<Record<Lang, Record<string, string>>>;
  mutations: Mutation[];
  /** Explanation, given the verified correct answer text. */
  explain: (answer: string, lang: Lang) => string;
  /**
   * error_class templates: the answer and every wrong option are the OUTCOME labels of running the programs
   * ("Compile error", "It prints …", "Runtime error") rather than their stdout (see outcomeLabel in pool.ts).
   */
  classifyOutcome?: boolean;
};

export type Template = {
  id: string;
  /** Bump when the generator changes meaningfully; the pool is rebuilt for a new version. */
  version: string;
  nodeIds: string[];
  type: QuestionType;
  subconcepts: string[];
  languages: Lang[];
  /** Seeds to try when building the pool (each must yield a distinct instance to count). */
  seeds: number;
  generate: (seed: number) => TemplateInstance | null;
};

/** Small deterministic PRNG for generators. */
export function prng(seed: number) {
  let s = (seed * 2654435761) >>> 0 || 1;
  const next = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 0x100000000; };
  return {
    next,
    int: (lo: number, hi: number) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: <T>(xs: readonly T[]): T => xs[Math.floor(next() * xs.length)],
    chance: (p: number) => next() < p,
    shuffle: <T>(xs: T[]): T[] => {
      const a = [...xs];
      for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
      return a;
    },
  };
}

/** Builds lineTags by finding the (1-based) lines that contain a marker substring. */
export function tagLines(code: string, marks: [string, string][]): Record<string, string> {
  const lines = code.split("\n");
  const out: Record<string, string> = {};
  for (const [needle, tag] of marks) {
    const i = lines.findIndex((l) => l.includes(needle));
    if (i >= 0 && !out[String(i + 1)]) out[String(i + 1)] = tag;
  }
  return out;
}

export const JAVA_MAIN = (body: string, extra = "", imports = "") =>
  `${imports ? imports + "\n" : ""}public class Main {\n${extra ? extra + "\n" : ""}    public static void main(String[] args) {\n${body}\n    }\n}`;
export const C_MAIN = (body: string, extra = "", includes = "#include <stdio.h>") =>
  `${includes}\n${extra ? extra + "\n" : ""}int main(void) {\n${body}\n    return 0;\n}`;
export const CPP_MAIN = (body: string, extra = "", includes = "#include <iostream>") =>
  `${includes}\n${extra ? extra + "\n" : ""}int main() {\n${body}\n    return 0;\n}`;
