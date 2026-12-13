import { describe, expect, it } from "vitest";
import { dailyPlan, yearPlan, planProgress, type PlanInputs } from "@/lib/plan/planner";

const base: PlanInputs = {
  date: "2026-12-14", minutes: 180, phase: "learn", dayOfWeek: 1, weeklyTestDay: 0,
  dueReviews: [], dueCards: 0, doubtsDue: 0, weak: [],
  next: [
    { nodeId: "ds.a", title: "DS A", track: "ds" }, { nodeId: "ds.b", title: "DS B", track: "ds" },
    { nodeId: "algo.a", title: "Algo A", track: "algo" }, { nodeId: "oop.a", title: "OOP A", track: "oop" },
  ],
  trackWeight: { ds: 0.4, algo: 0.3, oop: 0.2, str: 0.1 }, englishRotation: 0, grammarErrors: false,
};

describe("daily plan", () => {
  it("orders reviews, doubts, weak topics before new learning, then English and a sprint", () => {
    const p = dailyPlan({ ...base, dueReviews: [{ nodeId: "x", title: "X" }], doubtsDue: 3, weak: [{ nodeId: "w", title: "W" }] });
    const kinds = p.map((i) => i.kind);
    expect(kinds.slice(0, 3)).toEqual(["review", "doubts", "weak"]);
    expect(kinds.indexOf("learn")).toBeGreaterThan(kinds.indexOf("weak"));
    expect(kinds).toContain("english");
  });
  it("fits the time budget (English is always kept)", () => {
    const p = dailyPlan({ ...base, minutes: 40 });
    expect(p.some((i) => i.kind === "english")).toBe(true);
    expect(p.reduce((s, i) => s + i.minutes, 0)).toBeLessThanOrEqual(40);
  });
  it("splits new learning by weightage (DS first)", () => {
    const p = dailyPlan({ ...base, minutes: 300 }).filter((i) => i.kind === "learn");
    expect(p[0].id).toBe("learn:ds.a");
    expect(p.map((i) => i.id)).toContain("learn:algo.a");
  });
  it("rotates the English task and adds the weekly test on its day", () => {
    expect(dailyPlan({ ...base, englishRotation: 1 }).find((i) => i.kind === "english")!.id).toBe("english:precis");
    expect(dailyPlan({ ...base, dayOfWeek: 0 }).some((i) => i.kind === "weekly")).toBe(true);
  });
  it("adds mocks in the exam phase", () => {
    expect(dailyPlan({ ...base, phase: "exam", dayOfWeek: 3, minutes: 300 }).some((i) => i.kind === "mock")).toBe(true);
  });
});

describe("year plan", () => {
  const start = new Date("2026-01-01"), exam = new Date("2027-01-01");
  it("splits 50/25/25 and finds the current phase", () => {
    const y = yearPlan({ start, exam, today: new Date("2026-08-01"), split: { learn: 0.5, strengthen: 0.25, exam: 0.25 } });
    expect(y.phases.map((p) => p.days)).toEqual([183, 91, 91]);
    expect(y.current).toBe("strengthen");
  });
  it("reports progress against the plan", () => {
    const y = yearPlan({ start, exam, today: new Date("2026-04-01"), split: { learn: 0.5, strengthen: 0.25, exam: 0.25 } });
    const pr = planProgress(y, new Date("2026-04-01"), 180, 60);
    expect(pr.status).toBe("behind");
    expect(pr.diff).toBeLessThan(0);
  });
});
