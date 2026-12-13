import { describe, expect, it } from "vitest";
import { accuracyBy, confidenceCalibration, readiness } from "@/lib/analytics/compute";
import { attempt, q } from "./engine-fixtures";

describe("analytics", () => {
  it("accuracy by dimension ignores skips", () => {
    const a = q({ type: "output" }), b = q({ type: "trace" });
    const r = accuracyBy([attempt(a), attempt(a, { isCorrect: false }), attempt(b), attempt(b, { skipped: true, isCorrect: false })], (x) => x.type);
    expect(r.find((x) => x.key === "output")).toMatchObject({ n: 2, correct: 1, accuracy: 0.5 });
    expect(r.find((x) => x.key === "trace")).toMatchObject({ n: 1 });
  });
  it("confidence calibration: break-even is 20% for +1/−0.25 and net marks are computed", () => {
    const x = q();
    const guesses = Array.from({ length: 10 }, (_, i) => ({ ...attempt(x, { isCorrect: i < 3 }), confidence: "guess" }));
    const r = confidenceCalibration(guesses, 1, 0.25);
    expect(r.breakEven).toBeCloseTo(0.2);
    const g = r.rows.find((x) => x.tag === "guess")!;
    expect(g.accuracy).toBe(0.3);
    expect(g.netMarks).toBeCloseTo(3 - 7 * 0.25);
    expect(g.recommendation).toBe("attempt");
    const bad = confidenceCalibration(guesses.map((a, i) => ({ ...a, isCorrect: i < 1 })), 1, 0.25).rows.find((x) => x.tag === "guess")!;
    expect(bad.recommendation).toBe("skip");
  });
  it("readiness combines mastery, mocks, retention and backlog", () => {
    const r = readiness({ leaves: [{ weight: 1, state: "complete", accuracy: 0.9 }, { weight: 1, state: "not_started", accuracy: null }], mockRatio: null, completeTopics: 1, overdueReviews: 0, openDoubts: 0 });
    expect(r.parts.mastery).toBe(0.5);
    expect(r.score).toBe(Math.round(75 * 0.5 + 15 + 10));
  });
});
