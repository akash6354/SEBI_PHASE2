import { describe, expect, it } from "vitest";
import { transition, isReviewDue, type TopicEvent } from "@/lib/engine/state";
import type { TopicState } from "@/lib/engine/types";

const ALL_STATES: TopicState[] = ["not_started", "learning", "complete", "weak"];
const ALL_EVENTS: TopicEvent[] = [
  { type: "lesson_opened" },
  { type: "attempted" },
  { type: "completion_rule_met" },
  { type: "weak_triggered", reasons: ["r"] },
  { type: "review_failed", score: 0.5 },
  { type: "review_passed", score: 0.9 },
  { type: "mini_gauntlet_passed", score: 0.9 },
  { type: "mini_gauntlet_failed", score: 0.5 },
  { type: "reset" },
];

/** Expected target state for every (state, event) pair. Anything not listed stays put. */
const EXPECTED: Partial<Record<TopicState, Partial<Record<TopicEvent["type"], TopicState>>>> = {
  not_started: { lesson_opened: "learning", attempted: "learning", completion_rule_met: "complete" },
  learning: { completion_rule_met: "complete" },
  complete: { weak_triggered: "weak", review_failed: "weak" },
  weak: { mini_gauntlet_passed: "complete" },
};

describe("topic state machine", () => {
  for (const s of ALL_STATES)
    for (const e of ALL_EVENTS) {
      const expected = e.type === "reset" ? "not_started" : (EXPECTED[s]?.[e.type] ?? s);
      it(`${s} + ${e.type} → ${expected}`, () => {
        const t = transition(s, e);
        expect(t.to).toBe(expected);
        expect(t.changed).toBe(expected !== s);
      });
    }

  it("learning → complete schedules the first review", () => {
    expect(transition("learning", { type: "completion_rule_met" }).effects).toContainEqual({ kind: "schedule_first_review" });
  });
  it("complete → weak starts re-teaching with the reasons", () => {
    const t = transition("complete", { type: "weak_triggered", reasons: ["low accuracy"] });
    expect(t.effects).toContainEqual({ kind: "start_reteach", reasons: ["low accuracy"] });
  });
  it("a failed review makes a complete topic weak", () => {
    const t = transition("complete", { type: "review_failed", score: 0.6 });
    expect(t.to).toBe("weak");
    expect(t.effects[0]).toMatchObject({ kind: "start_reteach" });
  });
  it("a passed review reschedules from the score and stays complete", () => {
    const t = transition("complete", { type: "review_passed", score: 0.85 });
    expect(t.to).toBe("complete");
    expect(t.effects).toContainEqual({ kind: "schedule_review_from_score", score: 0.85 });
  });
  it("weak → complete uses a short review interval", () => {
    const t = transition("weak", { type: "mini_gauntlet_passed", score: 0.87 });
    expect(t.effects).toContainEqual({ kind: "schedule_short_review" });
  });
  it("learning topics are never made weak directly", () => {
    expect(transition("learning", { type: "weak_triggered", reasons: ["x"] }).to).toBe("learning");
  });

  it("review due is derived only for complete topics", () => {
    const now = new Date("2026-05-01");
    const past = new Date("2026-04-30");
    expect(isReviewDue("complete", past, now)).toBe(true);
    expect(isReviewDue("complete", new Date("2026-05-02"), now)).toBe(false);
    expect(isReviewDue("weak", past, now)).toBe(false);
    expect(isReviewDue("complete", null, now)).toBe(false);
  });
});
