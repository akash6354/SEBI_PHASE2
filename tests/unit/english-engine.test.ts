import { describe, expect, it } from "vitest";
import { englishCompletion, englishNextEvent, ENGLISH_RULE, type DrillFact, type TaskFact } from "@/lib/engine/english";
import { DEFAULT_SETTINGS } from "@/lib/settings";
import { transition } from "@/lib/engine/state";

const rule = DEFAULT_SETTINGS.completion, weak = DEFAULT_SETTINGS.weak;
const t0 = new Date("2027-01-01T00:00:00Z").getTime();
const at = (min: number) => new Date(t0 + min * 60_000);
/** n choice drills starting at minute `from`, the first `right` of them correct. */
const drills = (n: number, right: number, from = 0): DrillFact[] => Array.from({ length: n }, (_, i) => ({ drillId: `d${from + i}`, correct: i < right, createdAt: at(from + i) }));
const lessonDone = { sectionIds: ["a"], exampleIds: ["e"], sectionsOpened: ["a"], examplesStepped: ["e"] };
const task = (fraction: number | null, min: number): TaskFact => ({ taskId: "t", fraction, createdAt: at(min) });

describe("englishCompletion", () => {
  it("needs the lesson, a good drill window and (when the topic has tasks) a passed task", () => {
    const base = { rule, lesson: lessonDone, closedAvailable: 40, tasksAvailable: 0, tasks: [] as TaskFact[] };
    expect(englishCompletion({ ...base, drills: drills(20, 16) }).met).toBe(true);
    expect(englishCompletion({ ...base, drills: drills(20, 15) }).met).toBe(false); // 75% < 80%
    expect(englishCompletion({ ...base, drills: drills(19, 19) }).met).toBe(false); // window not full
    expect(englishCompletion({ ...base, lesson: { ...lessonDone, sectionsOpened: [] }, drills: drills(20, 20) }).met).toBe(false);
    const withTask = { ...base, tasksAvailable: 2, drills: drills(20, 20) };
    expect(englishCompletion({ ...withTask, tasks: [task(null, 1)] }).met).toBe(false);
    expect(englishCompletion({ ...withTask, tasks: [task(0.4, 1)] }).met).toBe(false);
    expect(englishCompletion({ ...withTask, tasks: [task(0.4, 1), task(ENGLISH_RULE.taskPass, 2)] }).met).toBe(true);
  });
  it("uses only the latest window and ignores open drills", () => {
    const open: DrillFact[] = Array.from({ length: 30 }, (_, i) => ({ drillId: `o${i}`, correct: null, createdAt: at(100 + i) }));
    const d = [...drills(10, 0), ...drills(20, 20, 50), ...open];
    expect(englishCompletion({ rule, lesson: lessonDone, closedAvailable: 40, tasksAvailable: 0, tasks: [], drills: d }).met).toBe(true);
  });
  it("shrinks the window to the drills that exist", () => {
    const c = englishCompletion({ rule, lesson: lessonDone, closedAvailable: 5, tasksAvailable: 0, tasks: [], drills: drills(5, 5) });
    expect(c.met).toBe(true);
    expect(englishCompletion({ rule, lesson: lessonDone, closedAvailable: 0, tasksAvailable: 0, tasks: [], drills: [] }).met).toBe(false);
  });
});

describe("englishNextEvent", () => {
  const met = { met: true, criteria: [] }, notMet = { met: false, criteria: [] };
  const base = { completion: notMet, drills: [] as DrillFact[], tasks: [] as TaskFact[], stateChangedAt: null, dueAt: null, now: at(10_000), weak };

  it("walks not_started → learning → complete through the real state machine", () => {
    expect(englishNextEvent({ ...base, state: "not_started" })).toBeNull();
    const e1 = englishNextEvent({ ...base, state: "not_started", drills: drills(1, 1) })!;
    expect(transition("not_started", e1).to).toBe("learning");
    expect(englishNextEvent({ ...base, state: "learning" })).toBeNull();
    const e2 = englishNextEvent({ ...base, state: "learning", completion: met })!;
    expect(transition("learning", e2).to).toBe("complete");
  });

  it("a complete topic turns weak on poor drills since completion, not before", () => {
    const old = drills(20, 0, 0); // before completion: ignored
    expect(englishNextEvent({ ...base, state: "complete", drills: old, stateChangedAt: at(1000) })).toBeNull();
    const bad = drills(20, 12, 2000); // 60% < 65%
    const ev = englishNextEvent({ ...base, state: "complete", drills: [...old, ...bad], stateChangedAt: at(1000) })!;
    expect(ev.type).toBe("weak_triggered");
    expect(transition("complete", ev).to).toBe("weak");
    expect(englishNextEvent({ ...base, state: "complete", drills: drills(20, 13, 2000), stateChangedAt: at(1000) })).toBeNull();
  });

  it("two poor full tasks in a row make it weak; one does not", () => {
    const s = { ...base, state: "complete" as const, stateChangedAt: at(0) };
    expect(englishNextEvent({ ...s, tasks: [task(0.3, 5)] })).toBeNull();
    expect(englishNextEvent({ ...s, tasks: [task(0.3, 5), task(0.6, 6)] })).toBeNull();
    expect(englishNextEvent({ ...s, tasks: [task(0.6, 4), task(0.3, 5), task(0.35, 6)] })?.type).toBe("weak_triggered");
  });

  it("a due review is passed or failed by the drills done after it fell due", () => {
    const s = { ...base, state: "complete" as const, stateChangedAt: at(0), dueAt: at(500), now: at(900) };
    expect(englishNextEvent({ ...s, drills: drills(9, 9, 600) })).toBeNull();
    expect(englishNextEvent({ ...s, drills: drills(10, 8, 600) })).toEqual({ type: "review_passed", score: 0.8 });
    const failed = englishNextEvent({ ...s, drills: drills(10, 5, 600) })!;
    expect(failed).toEqual({ type: "review_failed", score: 0.5 });
    expect(transition("complete", failed).to).toBe("weak");
    expect(englishNextEvent({ ...s, now: at(400), drills: drills(10, 10, 300) })).toBeNull(); // not due yet
  });

  it("a weak topic recovers after a strong run of drills", () => {
    const s = { ...base, state: "weak" as const, stateChangedAt: at(100) };
    expect(englishNextEvent({ ...s, drills: drills(15, 15, 0) })).toBeNull(); // before it became weak
    expect(englishNextEvent({ ...s, drills: drills(15, 11, 200) })).toBeNull(); // 73% < 80%
    const ev = englishNextEvent({ ...s, drills: drills(15, 12, 200) })!;
    expect(ev.type).toBe("mini_gauntlet_passed");
    expect(transition("weak", ev).to).toBe("complete");
  });
});
