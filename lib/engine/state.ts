/**
 * Topic state machine (SPEC §6.2): not_started → learning → complete ⇄ weak.
 * "Review due" is a derived flag on complete topics, not a state.
 * This is the ONLY place state transitions are decided.
 */
import type { TopicState } from "./types";

export type TopicEvent =
  | { type: "lesson_opened" }
  | { type: "attempted" }
  | { type: "completion_rule_met" }
  | { type: "weak_triggered"; reasons: string[] }
  | { type: "review_failed"; score: number }
  | { type: "review_passed"; score: number }
  | { type: "mini_gauntlet_passed"; score: number }
  | { type: "mini_gauntlet_failed"; score: number }
  | { type: "reset" };

export type Transition = {
  from: TopicState;
  to: TopicState;
  changed: boolean;
  /** Side effects the caller must apply (scheduling etc.). Pure data, no I/O here. */
  effects: TransitionEffect[];
};

export type TransitionEffect =
  | { kind: "schedule_first_review" }
  | { kind: "schedule_review_from_score"; score: number }
  | { kind: "schedule_short_review" }
  | { kind: "clear_review" }
  | { kind: "start_reteach"; reasons: string[] }
  | { kind: "clear_weak_focus" };

export function transition(from: TopicState, event: TopicEvent): Transition {
  const stay = (effects: TransitionEffect[] = []): Transition => ({ from, to: from, changed: false, effects });
  const go = (to: TopicState, effects: TransitionEffect[] = []): Transition => ({ from, to, changed: to !== from, effects });

  if (event.type === "reset") return go("not_started", [{ kind: "clear_review" }, { kind: "clear_weak_focus" }]);

  switch (from) {
    case "not_started":
      if (event.type === "lesson_opened" || event.type === "attempted") return go("learning");
      // Meeting the completion rule implies the learner has been working on it.
      if (event.type === "completion_rule_met") return go("complete", [{ kind: "schedule_first_review" }]);
      return stay();

    case "learning":
      if (event.type === "completion_rule_met") return go("complete", [{ kind: "schedule_first_review" }]);
      return stay();

    case "complete":
      if (event.type === "weak_triggered") return go("weak", [{ kind: "start_reteach", reasons: event.reasons }]);
      if (event.type === "review_failed")
        return go("weak", [{ kind: "start_reteach", reasons: [`Failed spaced review (${Math.round(event.score * 100)}%)`] }]);
      if (event.type === "review_passed") return stay([{ kind: "schedule_review_from_score", score: event.score }]);
      return stay();

    case "weak":
      if (event.type === "mini_gauntlet_passed") return go("complete", [{ kind: "schedule_short_review" }, { kind: "clear_weak_focus" }]);
      // Still weak after a failed mini-gauntlet; re-teaching continues.
      return stay();
  }
}

export const STATE_LABEL: Record<TopicState, string> = {
  not_started: "Not started",
  learning: "Learning",
  complete: "Complete",
  weak: "Weak",
};

/** Derived flag: a complete topic whose review is due. */
export function isReviewDue(state: TopicState, dueAt: Date | null, now: Date): boolean {
  return state === "complete" && dueAt !== null && dueAt.getTime() <= now.getTime();
}
