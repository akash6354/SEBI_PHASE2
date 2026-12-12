/** AI grading of Paper 1 answers against the stored rubric (SPEC §7.3). Falls back cleanly without a key. */
import { z } from "zod";
import { aiAvailable, aiJson } from "@/lib/ai";
import type { Rubric } from "./content";

export const GRAMMAR_CATEGORIES = ["articles", "prepositions", "tense", "subject-verb agreement", "parallelism", "punctuation", "modifiers", "word choice", "pronouns", "spelling", "sentence structure", "concision", "voice", "other"] as const;

export const Feedback = z.object({
  criteria: z.array(z.object({ id: z.string(), score: z.number(), max: z.number(), justification: z.string() })),
  corrections: z.array(z.object({ original: z.string(), corrected: z.string(), category: z.enum(GRAMMAR_CATEGORIES), explanation: z.string() })),
  strengths: z.array(z.string()),
  improvements: z.array(z.string()),
  modelRewrite: z.string(),
});
export type Feedback = z.infer<typeof Feedback> & { total: number; max: number };

const SYSTEM = `You are a strict, fair examiner for the descriptive English paper of a competitive exam for financial-regulator officers in India.
Grade ONLY against the rubric given. Award marks conservatively and consistently: the same answer must always get the same marks.
For every criterion give the score (any multiple of 0.5 up to the maximum) and a one- or two-sentence justification that quotes the answer.
List every language error as a correction with the exact original phrase, the corrected phrase, one category from the allowed list, and a short explanation.
Give 2–4 strengths, exactly 3 most important improvements, and a model rewrite of the answer at the same task length that would score full marks.
Never invent facts about the passage; judge précis and comprehension only against the passage and its key points.`;

export async function gradeWriting(params: {
  kind: "essay" | "precis" | "comprehension";
  rubric: Rubric;
  task: Record<string, unknown>;
  answer: string;
  checksSummary: string;
}): Promise<Feedback | null> {
  if (!aiAvailable()) return null;
  const { kind, rubric, task, answer } = params;
  let rubricText: string;
  let max: number;
  if (kind === "comprehension") {
    const qs = (task.questions as { q: string; marks: number; keyPoints: string[]; modelAnswer: string }[]);
    max = qs.reduce((s, q) => s + q.marks, 0);
    rubricText = qs.map((q, i) => `Q${i + 1} (${q.marks} marks): ${q.q}\nKey points: ${q.keyPoints.join("; ")}\nSplit each question's marks: ${rubric.criteria.map((c) => `${c.label} ${Math.round(c.max * 100)}%`).join(", ")}.`).join("\n\n")
      + `\n\nReturn one criterion per question, with id "q1", "q2", … and max equal to that question's marks.`;
  } else {
    max = rubric.total;
    rubricText = rubric.criteria.map((c) => `- ${c.id} (${c.max} marks) ${c.label}: ${c.guide}`).join("\n");
  }
  const taskText = kind === "essay"
    ? `Essay topic: ${task.topic}`
    : kind === "precis"
      ? `Passage (${String(task.passage).split(/\s+/).length} words):\n${task.passage}\n\nKey points: ${(task.keyPoints as string[]).join("; ")}`
      : `Passage:\n${task.passage}`;
  const user = `TASK (${kind})\n${taskText}\n\nRUBRIC\n${rubricText}\n\nDETERMINISTIC CHECKS ALREADY RUN\n${params.checksSummary}\n\nCANDIDATE ANSWER\n${answer}`;
  const fb = await aiJson({ schema: Feedback, system: SYSTEM, user, effort: "medium" });
  // Clamp to the rubric so a model slip can never exceed a criterion's maximum.
  const maxOf = new Map(kind === "comprehension"
    ? (task.questions as { marks: number }[]).map((q, i) => [`q${i + 1}`, q.marks] as const)
    : rubric.criteria.map((c) => [c.id, c.max] as const));
  const criteria = fb.criteria.filter((c) => maxOf.has(c.id)).map((c) => ({ ...c, max: maxOf.get(c.id)!, score: Math.max(0, Math.min(maxOf.get(c.id)!, Math.round(c.score * 2) / 2)) }));
  return { ...fb, criteria, improvements: fb.improvements.slice(0, 3), total: criteria.reduce((s, c) => s + c.score, 0), max };
}
