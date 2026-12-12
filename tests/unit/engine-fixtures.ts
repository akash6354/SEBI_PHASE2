import type { AttemptFact, QuestionMeta } from "@/lib/engine/types";
import type { Difficulty, QuestionType } from "@/lib/content/schemas";

let seq = 0;
const base = new Date("2026-03-01T04:00:00Z"); // 09:30 IST

export function at(dayOffset: number, minute = 0): Date {
  return new Date(base.getTime() + dayOffset * 86_400_000 + minute * 60_000);
}

export function q(p: Partial<QuestionMeta> & { type?: QuestionType; difficulty?: Difficulty } = {}): QuestionMeta {
  seq++;
  return {
    id: p.id ?? `q${seq}`,
    groupId: p.groupId ?? `g${seq}`,
    nodeIds: p.nodeIds ?? ["ds.stack.basics"],
    type: p.type ?? "output",
    difficulty: p.difficulty ?? "easy",
    language: p.language === undefined ? "python" : p.language,
    subconceptTags: p.subconceptTags ?? ["stack-lifo"],
    misconceptionTargets: p.misconceptionTargets ?? ["stack-fifo-confusion"],
  };
}

export function attempt(question: QuestionMeta, p: Partial<AttemptFact> = {}): AttemptFact {
  return {
    questionId: question.id,
    groupId: question.groupId,
    nodeIds: question.nodeIds,
    type: question.type,
    difficulty: question.difficulty,
    language: question.language,
    subconceptTags: question.subconceptTags,
    misconceptionTargets: question.misconceptionTargets,
    isCorrect: p.isCorrect ?? true,
    skipped: p.skipped ?? false,
    notSure: p.notSure ?? false,
    misconceptionTag: p.misconceptionTag ?? null,
    mode: p.mode ?? "gauntlet",
    sessionId: p.sessionId ?? "s1",
    createdAt: p.createdAt ?? at(0, seq),
  };
}
