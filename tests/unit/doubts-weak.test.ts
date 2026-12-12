import { describe, expect, it } from "vitest";
import { doubtKindFor, resolveProgress, countsTowardResolution, dayKey, type DoubtRef } from "@/lib/engine/doubts";
import { checkWeak, weakFocus, miniGauntletResult, suspectPrerequisites } from "@/lib/engine/weak";
import { DEFAULT_SETTINGS } from "@/lib/settings";
import { attempt, at, q } from "./engine-fixtures";

const NODE = "ds.stack.basics";

describe("doubt creation", () => {
  it("wrong, skipped and not-sure answers become doubts", () => {
    expect(doubtKindFor({ isCorrect: false, skipped: false, notSure: false })).toBe("wrong");
    expect(doubtKindFor({ isCorrect: false, skipped: true, notSure: false })).toBe("skipped");
    expect(doubtKindFor({ isCorrect: true, skipped: false, notSure: true })).toBe("not_sure");
    expect(doubtKindFor({ isCorrect: true, skipped: false, notSure: false })).toBeNull();
  });
});

describe("doubt resolution: 2 fresh variants, 2 different days", () => {
  const original = q({ type: "output", misconceptionTargets: ["postfix-operand-order"] });
  const doubt: DoubtRef = { questionId: original.id, groupId: original.groupId, nodeId: NODE, type: "output", misconceptionTag: "postfix-operand-order", createdAt: at(0) };
  const fresh1 = q({ type: "output", misconceptionTargets: ["postfix-operand-order"] });
  const fresh2 = q({ type: "output", misconceptionTargets: ["postfix-operand-order", "x"] });

  it("re-answering the identical question never counts", () => {
    const a = attempt(original, { createdAt: at(1) });
    expect(countsTowardResolution(doubt, a)).toBe(false);
  });
  it("another language rendering of the same group is not fresh", () => {
    const sameGroup = q({ groupId: original.groupId, language: "java", misconceptionTargets: ["postfix-operand-order"] });
    expect(countsTowardResolution(doubt, attempt(sameGroup, { createdAt: at(1) }))).toBe(false);
  });
  it("must match type and misconception", () => {
    const otherType = q({ type: "trace", misconceptionTargets: ["postfix-operand-order"] });
    const otherMis = q({ type: "output", misconceptionTargets: ["stack-fifo-confusion"] });
    expect(countsTowardResolution(doubt, attempt(otherType, { createdAt: at(1) }))).toBe(false);
    expect(countsTowardResolution(doubt, attempt(otherMis, { createdAt: at(1) }))).toBe(false);
  });
  it("wrong, skipped, not-sure or earlier answers do not count", () => {
    expect(countsTowardResolution(doubt, attempt(fresh1, { isCorrect: false, createdAt: at(1) }))).toBe(false);
    expect(countsTowardResolution(doubt, attempt(fresh1, { notSure: true, createdAt: at(1) }))).toBe(false);
    expect(countsTowardResolution(doubt, attempt(fresh1, { createdAt: at(-1) }))).toBe(false);
  });
  it("two fresh variants on the SAME day resolve only half", () => {
    const r = resolveProgress(doubt, [attempt(fresh1, { createdAt: at(1, 0) }), attempt(fresh2, { createdAt: at(1, 30) })]);
    expect(r.steps).toHaveLength(1);
    expect(r.resolved).toBe(false);
  });
  it("two fresh variants on two different days resolve it", () => {
    const r = resolveProgress(doubt, [attempt(fresh1, { createdAt: at(1) }), attempt(fresh2, { createdAt: at(3) })]);
    expect(r.resolved).toBe(true);
    expect(r.steps.map((s) => s.day)).toEqual([dayKey(at(1)), dayKey(at(3))]);
  });
  it("the same fresh variant on two days counts once", () => {
    const r = resolveProgress(doubt, [attempt(fresh1, { createdAt: at(1) }), attempt(fresh1, { createdAt: at(2) })]);
    expect(r.resolved).toBe(false);
  });
  it("days are counted in the learner's timezone", () => {
    // 23:00 and 01:00 IST are different days, but the same UTC day
    const d1 = new Date("2026-03-05T17:30:00Z"); // 23:00 IST
    const d2 = new Date("2026-03-05T19:30:00Z"); // 01:00 IST next day
    expect(dayKey(d1)).not.toBe(dayKey(d2));
    expect(dayKey(d1, "UTC")).toBe(dayKey(d2, "UTC"));
  });
});

describe("weak triggers", () => {
  const rule = DEFAULT_SETTINGS.weak;
  const now = at(30);
  const qs = Array.from({ length: 20 }, () => q());

  it("rolling accuracy below 65% over the last 20 attempts", () => {
    const attempts = qs.map((x, i) => attempt(x, { isCorrect: i % 2 === 0, createdAt: at(10, i) })); // 50%
    const r = checkWeak({ nodeId: NODE, attempts, doubts: [], rule, strict: false, now });
    expect(r.weak).toBe(true);
    expect(r.rollingAccuracy).toBe(0.5);
  });
  it("does not fire with ≥65% or with fewer than 20 attempts", () => {
    const ok = qs.map((x, i) => attempt(x, { isCorrect: i % 3 !== 0, createdAt: at(10, i) })); // 13/20 = 65%
    expect(checkWeak({ nodeId: NODE, attempts: ok, doubts: [], rule, strict: false, now }).weak).toBe(false);
    const few = qs.slice(0, 10).map((x, i) => attempt(x, { isCorrect: false, createdAt: at(10, i) }));
    expect(checkWeak({ nodeId: NODE, attempts: few, doubts: [], rule, strict: false, now }).weak).toBe(false);
  });
  it("3 open doubts with the same misconception within 14 days", () => {
    const d = (day: number, tag = "postfix-operand-order", status: "open" | "resolved" = "open") => ({ nodeId: NODE, misconceptionTag: tag, createdAt: at(day), status });
    expect(checkWeak({ nodeId: NODE, attempts: [], doubts: [d(20), d(25), d(29)], rule, strict: false, now }).weak).toBe(true);
    // one is too old
    expect(checkWeak({ nodeId: NODE, attempts: [], doubts: [d(10), d(25), d(29)], rule, strict: false, now }).weak).toBe(false);
    // one is resolved
    expect(checkWeak({ nodeId: NODE, attempts: [], doubts: [d(20, undefined, "resolved"), d(25), d(29)], rule, strict: false, now }).weak).toBe(false);
    // different tags
    expect(checkWeak({ nodeId: NODE, attempts: [], doubts: [d(20, "a"), d(25, "b"), d(29)], rule, strict: false, now }).weak).toBe(false);
  });
  it("a failed spaced review (below 70%)", () => {
    expect(checkWeak({ nodeId: NODE, attempts: [], doubts: [], rule, strict: false, now, reviewScore: 0.69 }).weak).toBe(true);
    expect(checkWeak({ nodeId: NODE, attempts: [], doubts: [], rule, strict: false, now, reviewScore: 0.7 }).weak).toBe(false);
  });
  it("strict weak mode: any single wrong answer", () => {
    const wrong = attempt(qs[0], { isCorrect: false });
    expect(checkWeak({ nodeId: NODE, attempts: [wrong], doubts: [], rule, strict: true, now, latest: wrong }).weak).toBe(true);
    expect(checkWeak({ nodeId: NODE, attempts: [wrong], doubts: [], rule, strict: false, now, latest: wrong }).weak).toBe(false);
  });
});

describe("re-teaching", () => {
  it("focus ranks the failing subconcepts, misconceptions and types", () => {
    const a = q({ subconceptTags: ["stack-top-index"], type: "trace" });
    const b = q({ subconceptTags: ["stack-top-index", "stack-overflow-check"], type: "output" });
    const f = weakFocus(NODE, [
      attempt(a, { isCorrect: false, misconceptionTag: "stack-top-off-by-one" }),
      attempt(b, { isCorrect: false, misconceptionTag: "stack-top-off-by-one" }),
      attempt(b, { isCorrect: true }),
    ]);
    expect(f.subconcepts[0]).toBe("stack-top-index");
    expect(f.misconceptions).toEqual(["stack-top-off-by-one"]);
    expect(f.types.sort()).toEqual(["output", "trace"]);
  });
  it("mini-gauntlet passes at ≥80% over ≥15 answers", () => {
    const rule = DEFAULT_SETTINGS.weak;
    const ans = (c: number, n: number) => Array.from({ length: n }, (_, i) => ({ isCorrect: i < c }));
    expect(miniGauntletResult(ans(12, 15), rule)).toMatchObject({ done: true, passed: true });
    expect(miniGauntletResult(ans(11, 15), rule)).toMatchObject({ done: true, passed: false });
    expect(miniGauntletResult(ans(10, 10), rule)).toMatchObject({ done: false, passed: false });
  });
  it("back-propagates to prerequisites that own the misconceptions", () => {
    const prereqs: Record<string, string[]> = { "ds.bst.search-insert": ["ds.bt.traversals"], "ds.bt.traversals": ["lang.recursion.basics"], "lang.recursion.basics": [] };
    const owners: Record<string, string> = { "recursion-base-case": "lang.recursion.basics", "bst-x": "ds.bst.search-insert", "unrelated": "ds.hash.chaining" };
    const s = suspectPrerequisites({
      nodeId: "ds.bst.search-insert",
      misconceptions: ["recursion-base-case", "bst-x", "unrelated"],
      ownerOf: (t) => owners[t] ?? null,
      prerequisitesOf: (n) => prereqs[n] ?? [],
    });
    expect(s).toEqual(["lang.recursion.basics"]);
  });
});
