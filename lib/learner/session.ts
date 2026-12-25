/** Practice sessions: gauntlet, mini-gauntlet, review, diagnostic, doubts, custom, check, sprint. */
import "server-only";
import crypto from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { getSyllabus } from "@/lib/content/syllabus";
import { TYPE_LABEL, MCQ_TYPES, type QuestionType } from "@/lib/content/schemas";
import { pickGauntlet, pickMixed, RECENT_WINDOW, type Requeue, type Freshness } from "@/lib/engine/select";
import { miniGauntletResult } from "@/lib/engine/weak";
import type { AttemptMode, QuestionMeta } from "@/lib/engine/types";
import { highlightLines } from "@/lib/highlight";
import { ENVIRONMENT_NOTE } from "@/lib/runner/piston";
import { SERVABLE, seenQuestionIds, settingsOf, openDoubts, saveProgress } from "./data";
import { questionIndex, invalidateQuestionCache } from "./question-cache";

const MCQ_SET = new Set<string>(MCQ_TYPES);
import { topicStatus, fireEvent, type TopicChange } from "./topic";
import type { User } from "@/lib/identity";

export type CustomFilters = {
  tracks?: string[];
  nodeIds?: string[];
  types?: QuestionType[];
  difficulties?: string[];
  languages?: string[];
  unseenOnly?: boolean;
  wrongBefore?: boolean;
  doubtsOnly?: boolean;
};

export type SessionState = {
  mode: AttemptMode;
  nodeId?: string;
  title: string;
  target: number; // 0 = open-ended (gauntlet)
  served: string[];
  answers: { questionId: string; isCorrect: boolean; skipped: boolean; groupId: string; clientId?: string }[];
  requeue: Requeue[];
  filters?: CustomFilters;
  ids?: string[]; // fixed list (check-yourself)
  current: string | null;
  finished: boolean;
  outcome?: { score: number; passed?: boolean; changes: TopicChange[]; message: string };
  targetSecondsPerQuestion?: number;
};

const MODE_TITLE: Partial<Record<AttemptMode, string>> = {
  gauntlet: "Topic Gauntlet", mini_gauntlet: "Re-teach: mini-gauntlet", review: "Spaced review", diagnostic: "Diagnostic quiz",
  doubts: "Practice my doubts", custom: "Custom practice", check: "Check yourself", sprint: "Speed sprint", learn: "Practice",
};

export async function createSession(user: User, mode: AttemptMode, opts: { nodeId?: string; filters?: CustomFilters; ids?: string[]; target?: number } = {}) {
  const settings = settingsOf(user);
  const syl = getSyllabus();
  const node = opts.nodeId ? syl.byId.get(opts.nodeId) : undefined;
  const target =
    opts.target ??
    (mode === "gauntlet" ? 0
      : mode === "mini_gauntlet" ? Math.max(15, settings.weak.miniGauntletSize)
      : mode === "review" ? 12
      : mode === "diagnostic" ? 8
      : mode === "sprint" ? 10
      : mode === "check" ? (opts.ids?.length ?? 5)
      : 20);
  const state: SessionState = {
    mode, nodeId: opts.nodeId, title: `${MODE_TITLE[mode] ?? "Practice"}${node ? ` · ${node.title}` : ""}`, target, served: [], answers: [],
    requeue: [], filters: opts.filters, ids: opts.ids, current: null, finished: false,
    ...(mode === "sprint" ? { targetSecondsPerQuestion: 60 } : {}),
  };
  const id = crypto.randomUUID();
  await db.insert(schema.sessions).values({ id, userId: user.id, mode, nodeId: opts.nodeId ?? null, state });
  return id;
}

export async function getSession(user: User, id: string) {
  const s = await db.query.sessions.findFirst({ where: and(eq(schema.sessions.id, id), eq(schema.sessions.userId, user.id)) });
  return s ? { ...s, state: s.state as unknown as SessionState } : null;
}

async function saveState(id: string, state: SessionState) {
  await db.update(schema.sessions).set({ state, updatedAt: new Date(), ...(state.finished ? { finishedAt: new Date() } : {}) }).where(eq(schema.sessions.id, id));
}

async function freshnessFor(user: User, questions: QuestionMeta[], state: SessionState): Promise<Freshness> {
  const seen = await seenQuestionIds(user.id, questions.map((q) => q.id));
  const groupOf = new Map(questions.map((q) => [q.id, q.groupId]));
  const seenGroups = new Set([...seen].map((id) => groupOf.get(id)!).filter(Boolean));
  const recent = state.answers.slice(-RECENT_WINDOW).map((a) => a.groupId);
  return { seen, seenGroups, recentGroups: recent };
}

/** Candidate pool (metadata) for a session, filtered in memory from the servable-question index. */
async function candidates(user: User, state: SessionState): Promise<QuestionMeta[]> {
  const idx = await questionIndex();
  const isMcq = (q: QuestionMeta) => MCQ_SET.has(q.type);
  if (state.ids?.length) {
    const want = new Set(state.ids);
    return idx.all.filter((q) => want.has(q.id) || want.has(q.groupId));
  }
  if (state.nodeId) return (idx.byNode.get(state.nodeId) ?? []).filter(isMcq);

  const syl = getSyllabus();
  const settings = settingsOf(user);
  const f = state.filters ?? {};
  let nodeIds = f.nodeIds?.length ? f.nodeIds : syl.leaves.filter((n) => (settings.showExtended || n.tier !== "extended") && n.track !== "eng").map((n) => n.id);
  if (f.tracks?.length) nodeIds = nodeIds.filter((n) => f.tracks!.includes(syl.trackOf(n)));
  if (state.mode === "doubts" || f.doubtsOnly) {
    const ds = await openDoubts(user.id);
    nodeIds = nodeIds.filter((n) => ds.some((d) => d.nodeId === n));
  }
  if (!nodeIds.length) return [];
  // Union of the per-node lists (a question mapped to several nodes appears once).
  const seen = new Set<string>();
  let rows: QuestionMeta[] = [];
  for (const n of nodeIds) for (const q of idx.byNode.get(n) ?? []) if (!seen.has(q.id) && isMcq(q)) { seen.add(q.id); rows.push(q); }
  if (f.types?.length) rows = rows.filter((q) => f.types!.includes(q.type));
  if (f.difficulties?.length) rows = rows.filter((q) => f.difficulties!.includes(q.difficulty));
  if (f.languages?.length) rows = rows.filter((q) => q.language === null || f.languages!.includes(q.language));
  if (f.wrongBefore) {
    const wrong = new Set((await db.selectDistinct({ id: schema.attempts.questionId }).from(schema.attempts).where(and(eq(schema.attempts.userId, user.id), eq(schema.attempts.isCorrect, false)))).map((w) => w.id));
    const groups = new Set(rows.filter((q) => wrong.has(q.id)).map((q) => q.groupId));
    rows = rows.filter((q) => groups.has(q.groupId));
  }
  return rows;
}

export type ServedQuestion = {
  sessionId: string;
  index: number;
  target: number;
  id: string;
  groupId: string;
  nodeIds: string[];
  nodeTitle: string;
  type: string;
  typeLabel: string;
  difficulty: string;
  language: string | null;
  stem: string;
  code: string | null;
  codeHtml: string[] | null;
  options: { id: string; text: string }[];
  correctOption: string;
  feedback: Record<string, { whyWrong: string | null; misconception: string | null; misconceptionTitle: string | null; lesson: string | null }>;
  explanation: string;
  lineTags: Record<string, string>;
  watchedVars: string[];
  hasTrace: boolean;
  environment: string | null;
  reason?: string;
};

export async function serveQuestion(sessionId: string, state: SessionState, q: typeof schema.questions.$inferSelect, reason?: string): Promise<ServedQuestion> {
  const syl = getSyllabus();
  return {
    sessionId,
    index: state.answers.length + 1,
    target: state.target,
    id: q.id,
    groupId: q.groupId,
    nodeIds: q.nodeIds,
    nodeTitle: syl.byId.get(q.nodeIds[0])?.title ?? q.nodeIds[0],
    type: q.type,
    typeLabel: TYPE_LABEL[q.type as QuestionType] ?? q.type,
    difficulty: q.difficulty,
    language: q.language,
    stem: q.stem,
    code: q.code,
    codeHtml: q.code ? await highlightLines(q.code, q.language ?? "text") : null,
    options: q.options.map((o) => ({ id: o.id, text: o.text })),
    correctOption: q.options.find((o) => o.isCorrect)!.id,
    feedback: Object.fromEntries(
      q.options.map((o) => {
        const m = o.misconceptionTag ? syl.misconceptions.get(o.misconceptionTag) : undefined;
        return [o.id, { whyWrong: o.whyWrong, misconception: o.misconceptionTag, misconceptionTitle: m?.title ?? null, lesson: m?.lesson ?? null }];
      }),
    ),
    explanation: q.explanation,
    lineTags: q.lineTags,
    watchedVars: q.watchedVars,
    hasTrace: q.trace != null,
    environment: q.language && q.language !== "python" ? ENVIRONMENT_NOTE : q.language === "python" ? "Python 3.12" : null,
    reason,
  };
}

/** Returns the current (unanswered) question, picking a new one if needed. null = session finished / nothing left. */
export async function nextQuestion(user: User, sessionId: string): Promise<{ question: ServedQuestion | null; state: SessionState }> {
  const s = await getSession(user, sessionId);
  if (!s) throw new Error("no such session");
  const state = s.state;
  if (state.finished) return { question: null, state };

  if (state.current) {
    // Re-check: a question retired mid-session (e.g. after a report) must not be served again on reload.
    const q = await db.query.questions.findFirst({ where: and(eq(schema.questions.id, state.current), SERVABLE) });
    if (q) return { question: await serveQuestion(sessionId, state, q), state };
    state.current = null;
  }
  if (state.target > 0 && state.answers.length >= state.target) {
    await finishSession(user, sessionId, state);
    return { question: null, state };
  }

  const settings = settingsOf(user);
  for (let attempt = 0; attempt < 3; attempt++) {
    const r = await pickNext(user, state, settings);
    if (!r.picked) break;
    // Serve only what the database says is servable right now (the in-memory index may lag a seed by seconds).
    const row = await db.query.questions.findFirst({ where: and(eq(schema.questions.id, r.picked.id), SERVABLE) });
    if (!row) { invalidateQuestionCache(); continue; }
    state.current = row.id;
    state.served.push(row.id);
    await saveState(sessionId, state);
    return { question: await serveQuestion(sessionId, state, row, r.reason), state };
  }
  await finishSession(user, sessionId, state);
  return { question: null, state };
}

/** Chooses the next question's metadata for a session (no writes). */
async function pickNext(user: User, state: SessionState, settings: ReturnType<typeof settingsOf>): Promise<{ picked: QuestionMeta | null; reason?: string }> {
  let pool = await candidates(user, state);
  const fresh = await freshnessFor(user, pool, state);
  const seed = (Date.now() ^ state.answers.length * 2654435761) >>> 0;
  let picked: QuestionMeta | null = null;
  let reason: string | undefined;

  if (state.mode === "gauntlet" && state.nodeId) {
    const st = await topicStatus(user, state.nodeId);
    const creditedGroups = new Set(st.facts.filter((a) => a.isCorrect).map((a) => a.groupId));
    const g = pickGauntlet({ questions: pool, coverage: st.coverage, fresh, preferred: settings.preferredLanguages, requeue: state.requeue, answeredCount: state.answers.length, seed, creditedGroups });
    if (g) {
      picked = g.question;
      reason = g.reason === "requeue" ? `Fresh variant for a misconception you missed: ${getSyllabus().misconceptions.get(g.requeueUsed!.misconception)?.title ?? g.requeueUsed!.misconception}` : undefined;
      if (g.requeueUsed) state.requeue = state.requeue.filter((r) => r !== g.requeueUsed);
    }
  } else if (state.mode === "mini_gauntlet" && state.nodeId) {
    const p = await db.query.topicProgress.findFirst({ where: and(eq(schema.topicProgress.userId, user.id), eq(schema.topicProgress.nodeId, state.nodeId)) });
    const focus = p?.weakFocus;
    if (focus && (focus.misconceptions.length || focus.types.length)) {
      const focused = pool.filter((q) => q.misconceptionTargets.some((m) => focus.misconceptions.includes(m)) || focus.types.includes(q.type) || q.subconceptTags.some((t) => focus.subconcepts.includes(t)));
      if (focused.length >= 3) pool = focused;
    }
    picked = pickMixed({ questions: pool, fresh, preferred: settings.preferredLanguages, seed });
  } else if (state.mode === "doubts") {
    const ds = await openDoubts(user.id);
    const groupsOfDoubts = await db.select({ id: schema.questions.id, groupId: schema.questions.groupId, type: schema.questions.type }).from(schema.questions).where(inArray(schema.questions.id, ds.map((d) => d.questionId).concat(["-"])));
    const byQ = new Map(groupsOfDoubts.map((g) => [g.id, g]));
    for (const d of [...ds].reverse()) {
      const info = byQ.get(d.questionId);
      const cands = pool.filter((q) => q.nodeIds.includes(d.nodeId) && q.groupId !== info?.groupId && q.type === info?.type && (!d.misconceptionTag || q.misconceptionTargets.includes(d.misconceptionTag)));
      const q = pickMixed({ questions: cands, fresh, preferred: settings.preferredLanguages, seed });
      if (q && !fresh.seen.has(q.id)) { picked = q; reason = "A fresh variant for one of your doubts"; break; }
    }
    if (!picked) picked = pickMixed({ questions: pool, fresh, preferred: settings.preferredLanguages, seed });
  } else if (state.mode === "check" && state.ids) {
    // Lesson check-yourself lists name question groups (or rows); serve one preferred-language variant of each, in order.
    const done = new Set(state.answers.flatMap((a) => [a.questionId, a.groupId]));
    for (const ref of state.ids.filter((id) => !done.has(id))) {
      const v = pool.filter((q) => q.id === ref || q.groupId === ref);
      picked = pickMixed({ questions: v, fresh: { ...fresh, recentGroups: [] }, preferred: settings.preferredLanguages, seed });
      if (picked) break;
    }
  } else {
    const lastTypes = state.answers.slice(-2).map((a) => pool.find((q) => q.id === a.questionId)?.type).filter(Boolean) as QuestionType[];
    if (state.filters?.unseenOnly) pool = pool.filter((q) => !fresh.seen.has(q.id));
    picked = pickMixed({ questions: pool, fresh, preferred: settings.preferredLanguages, seed, avoidTypes: lastTypes });
  }

  return { picked, reason };
}

/** Bookkeeping after an answer: progress, gauntlet re-queues, end-of-session events. */
export async function onAnswered(user: User, sessionId: string, a: { clientId: string; questionId: string; isCorrect: boolean; skipped: boolean; misconceptionTag: string | null }) {
  const s = await getSession(user, sessionId);
  if (!s || s.state.finished) return null;
  const state = s.state;
  if (state.answers.some((x) => x.clientId === a.clientId)) return state; // replay (offline resend)
  const q = await db.query.questions.findFirst({ where: eq(schema.questions.id, a.questionId) });
  if (!q) return state;
  state.answers.push({ questionId: a.questionId, isCorrect: a.isCorrect, skipped: a.skipped, groupId: q.groupId, clientId: a.clientId });
  if (state.current === a.questionId) state.current = null;
  if ((state.mode === "gauntlet" || state.mode === "mini_gauntlet") && !a.isCorrect) {
    // Re-queue a fresh variant targeting the same misconception a few questions later (SPEC §6.5).
    const tags = a.misconceptionTag ? [a.misconceptionTag] : q.misconceptionTargets.slice(0, 1);
    for (const t of tags) state.requeue.push({ misconception: t, type: q.type, nodeId: state.nodeId ?? q.nodeIds[0], afterCount: state.answers.length + 2, fromGroup: q.groupId });
  }
  if (state.target > 0 && state.answers.length >= state.target) await finishSession(user, sessionId, state);
  else await saveState(sessionId, state);
  return state;
}

export async function finishSession(user: User, sessionId: string, state: SessionState) {
  if (state.finished) return state;
  state.finished = true;
  state.current = null;
  const n = state.answers.length;
  const score = n ? state.answers.filter((x) => x.isCorrect).length / n : 0;
  const changes: TopicChange[] = [];
  const settings = settingsOf(user);
  let message = n ? `${Math.round(score * 100)}% correct (${state.answers.filter((x) => x.isCorrect).length}/${n}).` : "No questions answered.";
  let passed: boolean | undefined;

  if (state.nodeId && n > 0) {
    if (state.mode === "review" || state.mode === "diagnostic") {
      passed = score >= settings.weak.reviewPassThreshold;
      const c = await fireEvent(user, state.nodeId, passed ? { type: "review_passed", score } : { type: "review_failed", score });
      if (c) changes.push(c);
      if (state.mode === "diagnostic") await saveProgress(user.id, state.nodeId, { suspect: false });
      message += passed ? " Review passed — next review scheduled." : " Below the pass mark: this topic is now marked weak and will be re-taught.";
    } else if (state.mode === "mini_gauntlet") {
      const r = miniGauntletResult(state.answers, settings.weak);
      passed = r.passed;
      const c = await fireEvent(user, state.nodeId, passed ? { type: "mini_gauntlet_passed", score } : { type: "mini_gauntlet_failed", score });
      if (c) changes.push(c);
      message += passed ? " Fixed! The topic is complete again, with a short review interval." : ` Pass mark is ${Math.round(settings.weak.miniGauntletPass * 100)}%. Re-read the focused sections and try again.`;
    }
  }
  state.outcome = { score, passed, changes, message };
  await saveState(sessionId, state);
  return state;
}
