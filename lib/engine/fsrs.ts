/** FSRS at two levels (SPEC §6.8): topics (review quizzes) and cards (resolved doubts, flashcards). */
import { DefaultScheduler, Rating } from "ts-fsrs";

type Scheduler = Awaited<ReturnType<typeof DefaultScheduler>>;
type FsrsCard = Parameters<Scheduler["review"]>[0]["card"];
export type StoredCard = Record<string, unknown>;

let schedulerP: Promise<Scheduler> | null = null;
function scheduler(): Promise<Scheduler> {
  if (!schedulerP) schedulerP = DefaultScheduler({ enableShortTerm: false, enableFuzz: false, desiredRetention: 0.9, maximumInterval: 120 });
  return schedulerP;
}

export const GRADE = { again: Rating.Again, hard: Rating.Hard, good: Rating.Good, easy: Rating.Easy } as const;
export type GradeName = keyof typeof GRADE;

/** JSON-safe storage: Dates become ISO strings. */
export function serializeCard(c: unknown): StoredCard {
  return JSON.parse(JSON.stringify(c)) as StoredCard;
}
function revive(c: StoredCard): FsrsCard {
  return JSON.parse(JSON.stringify(c), (k, v) => (/At$/.test(k) && typeof v === "string" ? new Date(v) : v)) as FsrsCard;
}

export async function newCard(now: Date): Promise<StoredCard> {
  return serializeCard((await scheduler()).newCard({ now }) as FsrsCard);
}

export async function reviewCard(stored: StoredCard | null, grade: GradeName, now: Date): Promise<{ card: StoredCard; dueAt: Date }> {
  const s = await scheduler();
  const card = stored ? revive(stored) : (s.newCard({ now }) as FsrsCard);
  // ts-fsrs v6 overloads review() per model version; the stored card is whatever newCard/review produced.
  const r = s.review({ card: card as never, grade: GRADE[grade], now });
  return { card: serializeCard(r.card), dueAt: new Date(r.card.dueAt) };
}

/** Maps a topic-review quiz score to an FSRS grade. Below the pass threshold is a lapse. */
export function gradeFromScore(score: number, passThreshold = 0.7): GradeName {
  if (score < passThreshold) return "again";
  if (score < 0.8) return "hard";
  if (score < 0.95) return "good";
  return "easy";
}

/** First review after a topic becomes complete: treat completion as a "good" review. */
export async function scheduleFirstReview(now: Date) {
  return reviewCard(null, "good", now);
}

/** After a weak topic is fixed: short interval (1 day) regardless of history. */
export function shortReviewDue(now: Date, days = 1): Date {
  return new Date(now.getTime() + days * 86_400_000);
}

/** Grade for a card answered as a question (doubt cards): correct + sure = good, correct + unsure = hard. */
export function gradeFromAnswer(isCorrect: boolean, confidence: string | null): GradeName {
  if (!isCorrect) return "again";
  if (confidence === "guess" || confidence === "fifty") return "hard";
  return "good";
}
