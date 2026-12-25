/** Applies the pure engine to one user's topic and persists the result. */
import "server-only";
import { getSyllabus } from "@/lib/content/syllabus";
import { getLesson } from "@/lib/content/lessons";
import { transition, type TopicEvent, type TransitionEffect } from "@/lib/engine/state";
import { computeCoverage } from "@/lib/engine/coverage";
import { checkCompletion } from "@/lib/engine/completion";
import { englishCompletion, englishNextEvent } from "@/lib/engine/english";
import { englishFacts } from "./english";
import { checkWeak, weakFocus, suspectPrerequisites } from "@/lib/engine/weak";
import { scheduleFirstReview, reviewCard, gradeFromScore, shortReviewDue, type StoredCard } from "@/lib/engine/fsrs";
import type { AttemptFact, TopicState } from "@/lib/engine/types";
import { attemptFacts, getProgress, saveProgress, servableQuestionsForNode, openDoubts, stateOf, settingsOf, type Progress } from "./data";
import type { User } from "@/lib/identity";

export type TopicChange = { nodeId: string; from: TopicState; to: TopicState; reasons?: string[] };

async function applyEffects(user: User, nodeId: string, p: Progress, effects: TransitionEffect[], facts: AttemptFact[], now: Date) {
  const patch: Parameters<typeof saveProgress>[2] = {};
  for (const e of effects) {
    if (e.kind === "schedule_first_review") {
      const r = await scheduleFirstReview(now);
      patch.fsrs = r.card; patch.dueAt = r.dueAt;
    } else if (e.kind === "schedule_review_from_score") {
      const r = await reviewCard((p.fsrs as StoredCard | null) ?? null, gradeFromScore(e.score), now);
      patch.fsrs = r.card; patch.dueAt = r.dueAt;
    } else if (e.kind === "schedule_short_review") {
      patch.dueAt = shortReviewDue(now, 1);
    } else if (e.kind === "clear_review") {
      patch.fsrs = null; patch.dueAt = null;
    } else if (e.kind === "start_reteach") {
      const focus = weakFocus(nodeId, facts);
      patch.weakReasons = e.reasons;
      patch.weakFocus = focus;
      // Prerequisite back-propagation (SPEC §6.7).
      const syl = getSyllabus();
      const suspects = suspectPrerequisites({
        nodeId,
        misconceptions: focus.misconceptions,
        ownerOf: (t) => syl.misconceptions.get(t)?.owner ?? null,
        prerequisitesOf: (n) => syl.byId.get(n)?.prerequisites ?? [],
      });
      for (const s of suspects) await saveProgress(user.id, s, { suspect: true });
    } else if (e.kind === "clear_weak_focus") {
      patch.weakFocus = null; patch.weakReasons = [];
    }
  }
  return patch;
}

/** Feeds one event to the state machine and persists the transition and its effects. */
export async function fireEvent(user: User, nodeId: string, event: TopicEvent, now = new Date()): Promise<TopicChange | null> {
  const p = await getProgress(user.id, nodeId);
  const t = transition(stateOf(p), event);
  const facts = t.effects.some((e) => e.kind === "start_reteach") ? await attemptFacts(user.id, nodeId) : [];
  const patch = await applyEffects(user, nodeId, p, t.effects, facts, now);
  if (t.changed || Object.keys(patch).length) await saveProgress(user.id, nodeId, { ...patch, state: t.to, ...(t.changed ? { stateChangedAt: now } : {}) });
  return t.changed ? { nodeId, from: t.from, to: t.to, reasons: event.type === "weak_triggered" ? event.reasons : undefined } : null;
}

export type TopicStatus = Awaited<ReturnType<typeof topicStatus>>;

/** Everything the topic page and the engine need about one leaf for one user. */
export async function topicStatus(user: User, nodeId: string) {
  const settings = settingsOf(user);
  const syl = getSyllabus();
  const node = syl.byId.get(nodeId);
  if (!node) throw new Error(`unknown node ${nodeId}`);
  const [questions, facts, progress, doubts] = await Promise.all([
    servableQuestionsForNode(nodeId),
    attemptFacts(user.id, nodeId),
    getProgress(user.id, nodeId),
    openDoubts(user.id, nodeId),
  ]);
  const lesson = getLesson(nodeId);
  const coverage = computeCoverage({
    nodeId,
    applicableTypes: node.applicableQuestionTypes.filter((t) => t !== "coding"),
    questions,
    attempts: facts,
    preferredLanguages: settings.preferredLanguages,
    minCorrectPerCell: settings.completion.minCorrectPerCell,
  });
  const lp = progress.lessonProgress ?? { sectionsOpened: [], examplesStepped: [] };
  const lessonStatus = lesson
    ? { sectionIds: lesson.sections.map((s) => s.id), exampleIds: lesson.examples.map((e) => e.id), sectionsOpened: lp.sectionsOpened, examplesStepped: lp.examplesStepped }
    : null;
  // Track E has no verified MCQs: drills and full tasks are its evidence (SPEC §7.1, D-040).
  const englishRaw = node.track === "eng" ? await englishFacts(user.id, nodeId) : null;
  // Banked English MCQs (D-030) are right-or-wrong evidence just like choice drills, so they share one window.
  const english = englishRaw && {
    ...englishRaw,
    drills: [...englishRaw.drills, ...facts.filter((a) => !a.skipped).map((a) => ({ drillId: a.questionId, correct: a.isCorrect, createdAt: a.createdAt }))]
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime()),
    closedAvailable: englishRaw.closedAvailable + questions.length,
  };
  const completion = english
    ? englishCompletion({ rule: settings.completion, lesson: lessonStatus, ...english })
    : checkCompletion({ nodeId, rule: settings.completion, lesson: lessonStatus, coverage, attempts: facts });
  return { node, settings, questions, facts, progress, doubts, lesson, coverage, completion, english, state: stateOf(progress) };
}

/**
 * Re-evaluates completion and weak triggers after new evidence (an attempt, a lesson step).
 * Returns the state changes that happened.
 */
export async function evaluateTopic(user: User, nodeId: string, opts: { latest?: AttemptFact; now?: Date } = {}): Promise<TopicChange[]> {
  const now = opts.now ?? new Date();
  const changes: TopicChange[] = [];
  let st = await topicStatus(user, nodeId);
  let state = st.state;

  if (st.english) {
    // Fire one event at a time and re-read, so each decision sees the state the previous one produced.
    for (let i = 0; i < 4; i++) {
      const p = st.progress;
      const ev = englishNextEvent({ state, completion: st.completion, drills: st.english!.drills, tasks: st.english!.tasks, stateChangedAt: p.stateChangedAt ?? null, dueAt: p.dueAt ?? null, now, weak: st.settings.weak });
      if (!ev) break;
      const c = await fireEvent(user, nodeId, ev, now);
      if (c) changes.push(c);
      st = await topicStatus(user, nodeId);
      if (!c && st.state === state && ev.type !== "review_passed") break;
      state = st.state;
    }
    return changes;
  }

  if ((state === "not_started" || state === "learning") && st.completion.met) {
    const c = await fireEvent(user, nodeId, { type: "completion_rule_met" }, now);
    if (c) { changes.push(c); state = c.to; }
  }
  if (state === "complete") {
    // Only evidence gathered since the topic (re)entered "complete" counts, so a just-recovered topic is
    // not immediately re-flagged by the misses that made it weak.
    const since = (await getProgress(user.id, nodeId)).stateChangedAt?.getTime() ?? 0;
    const w = checkWeak({
      nodeId,
      attempts: st.facts.filter((a) => a.createdAt.getTime() >= since),
      doubts: st.doubts.filter((d) => d.createdAt.getTime() >= since).map((d) => ({ nodeId: d.nodeId, misconceptionTag: d.misconceptionTag, createdAt: d.createdAt, status: d.status as "open" })),
      rule: st.settings.weak,
      strict: st.settings.strictWeakMode,
      now,
      latest: opts.latest,
    });
    if (w.weak) {
      const c = await fireEvent(user, nodeId, { type: "weak_triggered", reasons: w.reasons }, now);
      if (c) changes.push(c);
    }
    await saveProgress(user.id, nodeId, { rollingAccuracy: w.rollingAccuracy });
  } else {
    const win = st.facts.filter((a) => !a.skipped).slice(-st.settings.weak.rollingWindow);
    if (win.length) await saveProgress(user.id, nodeId, { rollingAccuracy: win.filter((a) => a.isCorrect).length / win.length });
  }
  return changes;
}
