import { describe, expect, it } from "vitest";
import { pickGauntlet, freshnessTier, freshRemaining } from "@/lib/engine/select";
import { computeCoverage } from "@/lib/engine/coverage";
import { unresolvedGauntletMisconceptions } from "@/lib/engine/completion";
import type { QuestionMeta } from "@/lib/engine/types";
import { attempt, at, q } from "./engine-fixtures";

const NODE = "ds.stack.basics";
const none = { seen: new Set<string>(), seenGroups: new Set<string>(), recentGroups: [] as string[] };

function cov(qs: QuestionMeta[], attempts = [] as ReturnType<typeof attempt>[]) {
  return computeCoverage({ nodeId: NODE, applicableTypes: ["output", "trace"], questions: qs, attempts, preferredLanguages: ["python"], minCorrectPerCell: 2 });
}

describe("question selection", () => {
  it("walks cells from easy upward", () => {
    const qs = [q({ type: "trace", difficulty: "hard" }), q({ type: "output", difficulty: "easy" }), q({ type: "output", difficulty: "medium" })];
    const p = pickGauntlet({ questions: qs, coverage: cov(qs), fresh: none, preferred: ["python"], requeue: [], answeredCount: 0, seed: 1 });
    expect(p?.question.difficulty).toBe("easy");
    expect(p?.reason).toBe("cell");
  });

  it("serves a due re-queue first, from a different group targeting the missed misconception", () => {
    const missed = q({ misconceptionTargets: ["postfix-operand-order"] });
    const fresh = q({ type: "trace", difficulty: "hard", misconceptionTargets: ["postfix-operand-order"] });
    const other = q({ type: "output", difficulty: "easy", misconceptionTargets: ["x"] });
    const qs = [missed, fresh, other];
    const requeue = [{ misconception: "postfix-operand-order", type: "output", nodeId: NODE, afterCount: 2, fromGroup: missed.groupId }];
    const early = pickGauntlet({ questions: qs, coverage: cov(qs), fresh: none, preferred: ["python"], requeue, answeredCount: 1, seed: 1 });
    expect(early?.reason).toBe("cell"); // not due yet
    const due = pickGauntlet({ questions: qs, coverage: cov(qs), fresh: none, preferred: ["python"], requeue, answeredCount: 2, seed: 1 });
    expect(due?.reason).toBe("requeue");
    expect(due?.question.id).toBe(fresh.id);
  });

  it("repeats a seen question only when the cell's pool is exhausted, and never a group already credited", () => {
    const a = q({ type: "output", difficulty: "easy" });
    const b = q({ type: "output", difficulty: "easy" });
    const qs = [a, b];
    const seen = { seen: new Set([a.id, b.id]), seenGroups: new Set([a.groupId, b.groupId]), recentGroups: [] };
    const credited = new Set([a.groupId]);
    const p = pickGauntlet({ questions: qs, coverage: cov(qs, [attempt(a)]), fresh: seen, preferred: ["python"], requeue: [], answeredCount: 5, seed: 3, creditedGroups: credited });
    expect(p?.question.id).toBe(b.id);
  });

  it("freshness tiers: unseen < other language of a seen group < seen < recent", () => {
    const x = q({ groupId: "G" });
    expect(freshnessTier(x, none)).toBe(0);
    expect(freshnessTier(x, { ...none, seenGroups: new Set(["G"]) })).toBe(1);
    expect(freshnessTier(x, { ...none, seen: new Set([x.id]), seenGroups: new Set(["G"]) })).toBe(2);
    expect(freshnessTier(x, { ...none, recentGroups: ["G"] })).toBe(3);
  });

  it("counts fresh questions remaining in the learner's languages", () => {
    const qs = [q({ language: "python" }), q({ language: "java" }), q({ language: null })];
    expect(freshRemaining(qs, none, ["python"])).toBe(2);
  });
});

describe("misconception re-check per miss", () => {
  it("each miss is fixed by a later correct answer from any OTHER group", () => {
    const g1 = q({ misconceptionTargets: ["m"] });
    const g2 = q({ misconceptionTargets: ["m"] });
    const miss1 = attempt(g1, { isCorrect: false, misconceptionTag: "m", createdAt: at(0, 1) });
    const miss2 = attempt(g2, { isCorrect: false, misconceptionTag: "m", createdAt: at(0, 2) });
    // g1 correct later fixes miss2 (other group) but not miss1 (same group)
    const fixA = attempt(g1, { isCorrect: true, createdAt: at(0, 3) });
    expect(unresolvedGauntletMisconceptions(NODE, [miss1, miss2, fixA])).toEqual(["m"]);
    const fixB = attempt(g2, { isCorrect: true, createdAt: at(0, 4) });
    expect(unresolvedGauntletMisconceptions(NODE, [miss1, miss2, fixA, fixB])).toEqual([]);
  });
});
