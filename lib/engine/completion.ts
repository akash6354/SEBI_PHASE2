/** The completion rule (SPEC §6.5). Pure. */
import type { CompletionRule } from "@/lib/settings";
import { requiredCells, type Coverage } from "./coverage";
import type { AttemptFact } from "./types";

export type Criterion = { id: string; label: string; met: boolean; detail: string };
export type CompletionResult = { met: boolean; criteria: Criterion[] };

export type LessonStatus = {
  sectionIds: string[];
  exampleIds: string[];
  sectionsOpened: string[];
  examplesStepped: string[];
};

/** "Lesson studied": every section opened and every worked example stepped through (shared with Track E). */
export function lessonCriterion(lesson: LessonStatus | null): Criterion {
  if (!lesson) return { id: "lesson", label: "Lesson studied", met: false, detail: "Lesson not available yet" };
  const openedMissing = lesson.sectionIds.filter((s) => !lesson.sectionsOpened.includes(s));
  const stepMissing = lesson.exampleIds.filter((e) => !lesson.examplesStepped.includes(e));
  return {
    id: "lesson",
    label: "All lesson sections opened and worked examples stepped through",
    met: openedMissing.length === 0 && stepMissing.length === 0,
    detail: `${lesson.sectionIds.length - openedMissing.length}/${lesson.sectionIds.length} sections, ${lesson.exampleIds.length - stepMissing.length}/${lesson.exampleIds.length} examples`,
  };
}

/**
 * Misconceptions missed in the gauntlet that have not yet been answered correctly on a fresh variant.
 * Each miss is fixed by a LATER correct answer to a question that targets the same misconception and
 * belongs to a different group than the question that was missed (a fresh variant).
 */
export function unresolvedGauntletMisconceptions(nodeId: string, attempts: AttemptFact[]): string[] {
  const g = attempts
    .filter((a) => a.nodeIds.includes(nodeId) && (a.mode === "gauntlet" || a.mode === "mini_gauntlet"))
    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  let open: { tag: string; group: string }[] = [];
  for (const a of g) {
    if (!a.isCorrect && a.misconceptionTag) open.push({ tag: a.misconceptionTag, group: a.groupId });
    else if (a.isCorrect) open = open.filter((m) => !(a.misconceptionTargets.includes(m.tag) && a.groupId !== m.group));
  }
  return [...new Set(open.map((m) => m.tag))];
}

export function checkCompletion(params: {
  nodeId: string;
  rule: CompletionRule;
  lesson: LessonStatus | null; // null when the node has no lesson yet
  coverage: Coverage;
  attempts: AttemptFact[]; // all attempts on this node
}): CompletionResult {
  const { nodeId, rule, lesson, coverage, attempts } = params;
  const criteria: Criterion[] = [];

  if (rule.requireLesson) criteria.push(lessonCriterion(lesson));

  const req = requiredCells(coverage);
  const sat = req.filter((c) => c.satisfied).length;
  criteria.push({
    id: "coverage",
    label: `Every type × difficulty cell has ≥${rule.minCorrectPerCell} correct answers`,
    met: req.length > 0 && sat === req.length,
    detail: req.length === 0 ? "No verified questions yet" : `${sat}/${req.length} cells`,
  });

  const g = attempts
    .filter((a) => a.nodeIds.includes(nodeId) && a.mode === "gauntlet")
    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  const window = g.slice(-rule.accuracyWindow);
  const acc = window.length ? window.filter((a) => a.isCorrect).length / window.length : 0;
  criteria.push({
    id: "accuracy",
    label: `≥${Math.round(rule.accuracyThreshold * 100)}% accuracy over the last ${rule.accuracyWindow} gauntlet answers`,
    met: window.length >= rule.accuracyWindow && acc >= rule.accuracyThreshold,
    detail: window.length < rule.accuracyWindow ? `${window.length}/${rule.accuracyWindow} answers so far` : `${Math.round(acc * 100)}%`,
  });

  if (rule.requireHardPerType) {
    const typesWithHard = [...new Set(req.filter((c) => c.difficulty === "hard").map((c) => c.type))];
    const done = typesWithHard.filter((t) =>
      attempts.some((a) => a.nodeIds.includes(nodeId) && a.type === t && a.difficulty === "hard" && a.isCorrect),
    );
    criteria.push({
      id: "hard",
      label: "At least one hard question correct for each type",
      met: done.length === typesWithHard.length,
      detail: `${done.length}/${typesWithHard.length} types`,
    });
  }

  if (rule.requireMisconceptionsFixed) {
    const open = unresolvedGauntletMisconceptions(nodeId, attempts);
    criteria.push({
      id: "misconceptions",
      label: "Every misconception missed in the gauntlet fixed on a fresh variant",
      met: open.length === 0,
      detail: open.length ? `${open.length} open: ${open.join(", ")}` : "none open",
    });
  }

  return { met: criteria.every((c) => c.met), criteria };
}
