import type { Difficulty, QuestionType } from "@/lib/content/schemas";

export type TopicState = "not_started" | "learning" | "complete" | "weak";

/** The parts of a question the engine reasons about. */
export type QuestionMeta = {
  id: string;
  groupId: string;
  nodeIds: string[];
  type: QuestionType;
  difficulty: Difficulty;
  language: string | null;
  subconceptTags: string[];
  /** Misconception tags carried by the wrong options: answering correctly shows these are under control. */
  misconceptionTargets: string[];
};

export type AttemptMode =
  | "learn" | "gauntlet" | "mini_gauntlet" | "review" | "diagnostic" | "doubts" | "custom"
  | "mock" | "sprint" | "weekly" | "check" | "plan";

/** An attempt joined with its question's metadata. */
export type AttemptFact = {
  questionId: string;
  groupId: string;
  nodeIds: string[];
  type: QuestionType;
  difficulty: Difficulty;
  language: string | null;
  subconceptTags: string[];
  misconceptionTargets: string[];
  isCorrect: boolean;
  skipped: boolean;
  notSure: boolean;
  /** Misconception tag of the wrong option chosen (null when correct or skipped). */
  misconceptionTag: string | null;
  mode: AttemptMode;
  sessionId: string | null;
  createdAt: Date;
  /** Sure / 50-50 / Guess tag (analytics only). */
  confidence?: string | null;
  timeMs?: number;
};
