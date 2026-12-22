import { paper, type ExamConfig } from "@/lib/exam-config";
import type { ExamFacts } from "@/components/exam/instructions";

export type ExamKind = "paper2" | "weekly" | "paper1";

/** Titles and the numbers quoted in the instructions, all read from the exam config (never hard-coded). */
export function examFacts(cfg: ExamConfig, kind: ExamKind): { paperTitle: string; section: string; facts: ExamFacts } {
  if (kind === "paper1") {
    const p1 = paper(cfg, "paper1")!;
    return { paperTitle: p1.title, section: p1.title, facts: { kind: "paper1", title: p1.title, minutes: p1.durationMinutes, sections: p1.sections.map((s) => ({ title: s.title, marks: s.marks, suggestedMinutes: s.suggestedMinutes })) } };
  }
  const p2 = paper(cfg, "paper2")!;
  const mcq = p2.sections.find((s) => s.kind === "mcq");
  const section = "Information Technology";
  if (kind === "weekly") {
    return { paperTitle: "Weekly test (Paper 2 practice)", section, facts: { kind: "mcq", title: "this weekly test", minutes: cfg.weeklyTest.durationMinutes, questions: cfg.weeklyTest.questions, marks: mcq?.marksPerQuestion ?? 1, negative: mcq?.negativeMarking ?? 0, section } };
  }
  return { paperTitle: p2.title, section, facts: { kind: "mcq", title: p2.title, minutes: p2.durationMinutes, questions: mcq?.questions ?? 0, marks: mcq?.marksPerQuestion ?? 1, negative: mcq?.negativeMarking ?? 0, section } };
}

/** Seconds elapsed since a timestamp (kept out of components so render stays pure). */
export function secondsSince(t: Date): number {
  return (Date.now() - t.getTime()) / 1000;
}
