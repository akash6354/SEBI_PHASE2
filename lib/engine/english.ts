/**
 * Track E (Paper 1) topic rules (SPEC §7.1, D-040). Pure.
 * The evidence is drills and banked MCQs (choice drills and questions are right or wrong; open drills are
 * self-checked against a model answer) and full tasks (essay, précis, comprehension) scored by the AI grader or the
 * learner's rubric checklist. The thresholds are the learner's own Paper 2 settings, so one set of numbers governs both.
 * States still change only through `transition` in ./state.ts: this module only decides which event to fire.
 */
import type { CompletionRule, WeakRule } from "@/lib/settings";
import { lessonCriterion, type CompletionResult, type Criterion, type LessonStatus } from "./completion";
import type { TopicEvent } from "./state";
import type { TopicState } from "./types";

/** `correct` is null for an open drill (no automatic right/wrong). */
export type DrillFact = { drillId: string; correct: boolean | null; createdAt: Date };
/** `fraction` is score / max, or null while the task is unscored (no AI key and no self-score yet). */
export type TaskFact = { taskId: string; fraction: number | null; createdAt: Date };

export const ENGLISH_RULE = {
  /** Choice drills in the completion window (fewer if the topic has fewer). */
  drillWindow: 20,
  /** A full task counts towards completion at this score. */
  taskPass: 0.5,
  /** Two scored tasks in a row below this make a complete topic weak. */
  taskWeak: 0.4,
  /** Choice drills done after a review falls due that make up the review. */
  reviewDrills: 10,
} as const;

const closed = (d: DrillFact[]) => d.filter((x) => x.correct !== null).sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
const accuracy = (d: DrillFact[]) => (d.length ? d.filter((x) => x.correct).length / d.length : 0);
const pct = (x: number) => `${Math.round(x * 100)}%`;

export function englishCompletion(p: {
  rule: CompletionRule;
  lesson: LessonStatus | null;
  drills: DrillFact[];
  /** Choice drills that exist for the topic. */
  closedAvailable: number;
  tasks: TaskFact[];
  /** Full tasks (essay / précis / comprehension) mapped to the topic. */
  tasksAvailable: number;
}): CompletionResult {
  const criteria: Criterion[] = [];
  if (p.rule.requireLesson) criteria.push(lessonCriterion(p.lesson));

  const need = Math.min(ENGLISH_RULE.drillWindow, p.closedAvailable);
  const window = closed(p.drills).slice(-need);
  criteria.push({
    id: "drills",
    label: `≥${pct(p.rule.accuracyThreshold)} over your last ${need} choice drills or questions`,
    met: need > 0 && window.length >= need && accuracy(window) >= p.rule.accuracyThreshold,
    detail: need === 0 ? "No choice drills for this topic yet" : window.length < need ? `${window.length}/${need} drills done` : `${pct(accuracy(window))} over the last ${need}`,
  });

  if (p.tasksAvailable > 0) {
    const scored = p.tasks.filter((t) => t.fraction !== null);
    const best = scored.length ? Math.max(...scored.map((t) => t.fraction!)) : null;
    criteria.push({
      id: "task",
      label: `One full task scored ≥${pct(ENGLISH_RULE.taskPass)}`,
      met: best !== null && best >= ENGLISH_RULE.taskPass,
      detail: best === null ? (p.tasks.length ? "Submitted, not scored yet: use AI grading or the rubric checklist" : "No task submitted yet") : `best ${pct(best)}`,
    });
  }
  return { met: criteria.every((c) => c.met), criteria };
}

/**
 * The next event the evidence calls for, or null. The caller fires it, re-reads the state and asks again,
 * so one call never has to reason about two transitions at once.
 */
export function englishNextEvent(p: {
  state: TopicState;
  completion: CompletionResult;
  drills: DrillFact[];
  tasks: TaskFact[];
  /** When the topic entered its current state (null = never changed). */
  stateChangedAt: Date | null;
  dueAt: Date | null;
  now: Date;
  weak: WeakRule;
}): TopicEvent | null {
  const since = p.stateChangedAt?.getTime() ?? 0;
  const drillsSince = closed(p.drills).filter((d) => d.createdAt.getTime() >= since);

  if (p.state === "not_started") return p.drills.length || p.tasks.length ? { type: "attempted" } : null;
  if (p.state === "learning") return p.completion.met ? { type: "completion_rule_met" } : null;

  if (p.state === "complete") {
    if (p.dueAt && p.now.getTime() >= p.dueAt.getTime()) {
      const review = closed(p.drills).filter((d) => d.createdAt.getTime() >= p.dueAt!.getTime()).slice(0, ENGLISH_RULE.reviewDrills);
      if (review.length >= ENGLISH_RULE.reviewDrills) {
        const score = accuracy(review);
        return score >= p.weak.reviewPassThreshold ? { type: "review_passed", score } : { type: "review_failed", score };
      }
    }
    const reasons: string[] = [];
    const recent = drillsSince.slice(-p.weak.rollingWindow);
    if (recent.length >= p.weak.rollingWindow && accuracy(recent) < p.weak.rollingThreshold)
      reasons.push(`Drill accuracy ${pct(accuracy(recent))} over the last ${recent.length} (below ${pct(p.weak.rollingThreshold)})`);
    const scored = p.tasks.filter((t) => t.fraction !== null && t.createdAt.getTime() >= since).sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
    const lastTwo = scored.slice(-2);
    if (lastTwo.length === 2 && lastTwo.every((t) => t.fraction! < ENGLISH_RULE.taskWeak))
      reasons.push(`Last two full tasks scored ${lastTwo.map((t) => pct(t.fraction!)).join(" and ")} (below ${pct(ENGLISH_RULE.taskWeak)})`);
    return reasons.length ? { type: "weak_triggered", reasons } : null;
  }

  // weak: recover with a run of choice drills, like the Paper 2 mini-gauntlet.
  const run = drillsSince.slice(-p.weak.miniGauntletSize);
  if (run.length >= p.weak.miniGauntletSize && accuracy(run) >= p.weak.miniGauntletPass) return { type: "mini_gauntlet_passed", score: accuracy(run) };
  return null;
}
