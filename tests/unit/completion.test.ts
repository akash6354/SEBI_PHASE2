import { describe, expect, it } from "vitest";
import { computeCoverage } from "@/lib/engine/coverage";
import { checkCompletion, unresolvedGauntletMisconceptions } from "@/lib/engine/completion";
import { DEFAULT_SETTINGS } from "@/lib/settings";
import type { AttemptFact, QuestionMeta } from "@/lib/engine/types";
import type { QuestionType, Difficulty } from "@/lib/content/schemas";
import { attempt, at, q } from "./engine-fixtures";

const NODE = "ds.stack.basics";
const rule = DEFAULT_SETTINGS.completion;
const lessonDone = { sectionIds: ["a", "b"], exampleIds: ["we1"], sectionsOpened: ["a", "b"], examplesStepped: ["we1"] };

/** A small bank: 2 types × 4 difficulties, 4 groups per cell (32 questions). */
function bank(types: QuestionType[] = ["output", "concept"]): QuestionMeta[] {
  const out: QuestionMeta[] = [];
  for (const t of types)
    for (const d of ["easy", "medium", "hard", "exam_plus"] as Difficulty[])
      for (let i = 0; i < 4; i++) out.push(q({ type: t, difficulty: d, language: t === "concept" ? null : "python" }));
  return out;
}

/** Answers every question once, correctly, in gauntlet mode. */
function answerAll(qs: QuestionMeta[], opts: Partial<AttemptFact> = {}): AttemptFact[] {
  return qs.map((x, i) => attempt(x, { createdAt: at(0, i), ...opts }));
}

function run(qs: QuestionMeta[], attempts: AttemptFact[], lesson = lessonDone, prefs = ["python"]) {
  const coverage = computeCoverage({ nodeId: NODE, applicableTypes: ["output", "concept"], questions: qs, attempts, preferredLanguages: prefs, minCorrectPerCell: rule.minCorrectPerCell });
  return checkCompletion({ nodeId: NODE, rule, lesson, coverage, attempts });
}

describe("completion rule", () => {
  it("is met when every criterion holds", () => {
    const qs = bank();
    const r = run(qs, answerAll(qs));
    expect(r.criteria.filter((c) => !c.met)).toEqual([]);
    expect(r.met).toBe(true);
  });

  it("requires all lesson sections opened and worked examples stepped", () => {
    const qs = bank();
    const r = run(qs, answerAll(qs), { ...lessonDone, examplesStepped: [] });
    expect(r.met).toBe(false);
    expect(r.criteria.find((c) => c.id === "lesson")?.met).toBe(false);
  });

  it("requires ≥2 correct per (type × difficulty) cell", () => {
    const qs = bank();
    // keep only 1 correct answer in the concept|hard cell
    const attempts = answerAll(qs).filter((a, i, all) => !(a.type === "concept" && a.difficulty === "hard" && all.slice(0, i).filter((b) => b.type === "concept" && b.difficulty === "hard").length >= 1));
    const r = run(qs, attempts);
    expect(r.criteria.find((c) => c.id === "coverage")?.met).toBe(false);
  });

  it("the same question answered in two languages counts once", () => {
    const one = q({ type: "output", difficulty: "easy", groupId: "same", language: "python" });
    const two = { ...one, id: one.id + ".java", language: "java" };
    const other = q({ type: "output", difficulty: "easy", language: "python" });
    const cov = computeCoverage({ nodeId: NODE, applicableTypes: ["output"], questions: [one, two, other], attempts: [attempt(one), attempt(two)], preferredLanguages: ["python", "java"], minCorrectPerCell: 2 });
    expect(cov.byKey.get("output|easy")?.satisfied).toBe(false);
    // with only one group available, that one group is enough
    const thin = computeCoverage({ nodeId: NODE, applicableTypes: ["output"], questions: [one, two], attempts: [attempt(one)], preferredLanguages: ["python", "java"], minCorrectPerCell: 2 });
    expect(thin.byKey.get("output|easy")?.satisfied).toBe(true);
  });

  it("counts a cell only in a preferred language (language-neutral counts everywhere)", () => {
    const qs = bank();
    const javaQs = bank(["output"]).map((x) => ({ ...x, language: "java" }));
    // python answers don't count for a Java-only learner when Java content exists for the cell
    const r = run([...qs, ...javaQs], answerAll(qs), lessonDone, ["java"]);
    expect(r.criteria.find((c) => c.id === "coverage")?.met).toBe(false);
    expect(r.criteria.find((c) => c.id === "coverage")?.detail).toBe("4/8 cells");
    const cov = computeCoverage({ nodeId: NODE, applicableTypes: ["output", "concept"], questions: qs, attempts: answerAll(qs), preferredLanguages: ["java"], minCorrectPerCell: 2 });
    expect(cov.byKey.get("concept|easy")?.satisfied).toBe(true); // language-neutral
  });

  it("ignores cells with no available content", () => {
    const qs = bank(["output"]); // no concept questions exist yet
    const r = run(qs, answerAll(qs));
    expect(r.criteria.find((c) => c.id === "coverage")?.detail).toBe("4/4 cells");
  });

  it("needs ≥80% accuracy over the last 30 gauntlet answers", () => {
    const qs = bank();
    const good = answerAll(qs); // 24 correct
    const wrong = Array.from({ length: 8 }, (_, i) => attempt(qs[i], { isCorrect: false, createdAt: at(1, i) }));
    const r = run(qs, [...good, ...wrong]); // last 30: 22 correct + 8 wrong = 73%
    expect(r.criteria.find((c) => c.id === "accuracy")?.met).toBe(false);
  });

  it("needs the full accuracy window", () => {
    const qs = bank(["output"]).slice(0, 8);
    const r = run(qs, answerAll(qs));
    expect(r.criteria.find((c) => c.id === "accuracy")?.met).toBe(false);
  });

  it("needs at least one hard correct per type", () => {
    const qs = bank();
    const r = run(qs, answerAll(qs).filter((a) => !(a.type === "concept" && a.difficulty === "hard")));
    expect(r.criteria.find((c) => c.id === "hard")?.met).toBe(false);
  });

  it("needs every missed misconception fixed on a fresh variant", () => {
    const qs = bank();
    const miss = attempt(qs[0], { isCorrect: false, misconceptionTag: "stack-fifo-confusion", createdAt: at(2) });
    // later correct answer on the SAME group does not fix it
    const same = attempt(qs[0], { isCorrect: true, createdAt: at(2, 5) });
    expect(unresolvedGauntletMisconceptions(NODE, [miss, same])).toEqual(["stack-fifo-confusion"]);
    // a fresh variant (different group) targeting the misconception does
    const fresh = attempt(qs[1], { isCorrect: true, createdAt: at(2, 6) });
    expect(unresolvedGauntletMisconceptions(NODE, [miss, same, fresh])).toEqual([]);
    // a fresh variant answered BEFORE the miss does not count
    const before = attempt(qs[1], { isCorrect: true, createdAt: at(1) });
    expect(unresolvedGauntletMisconceptions(NODE, [before, miss])).toEqual(["stack-fifo-confusion"]);
  });

  it("a fresh variant must target the missed misconception", () => {
    const a = q({ misconceptionTargets: ["stack-fifo-confusion"] });
    const b = q({ misconceptionTargets: ["stack-top-off-by-one"] });
    const miss = attempt(a, { isCorrect: false, misconceptionTag: "stack-fifo-confusion", createdAt: at(0, 1) });
    const other = attempt(b, { isCorrect: true, createdAt: at(0, 2) });
    expect(unresolvedGauntletMisconceptions(NODE, [miss, other])).toEqual(["stack-fifo-confusion"]);
  });

  it("can be configured off criterion by criterion", () => {
    const qs = bank(["output"]).slice(0, 8);
    const coverage = computeCoverage({ nodeId: NODE, applicableTypes: ["output"], questions: qs, attempts: answerAll(qs), preferredLanguages: ["python"], minCorrectPerCell: 2 });
    const r = checkCompletion({
      nodeId: NODE,
      rule: { ...rule, requireLesson: false, accuracyWindow: 8, requireHardPerType: false, requireMisconceptionsFixed: false },
      lesson: null,
      coverage,
      attempts: answerAll(qs),
    });
    expect(r.met).toBe(true);
  });
});
