/** Read-only summaries of every learner for the admin panel (one query per view, not one per user). */
import "server-only";
import { sql } from "@/lib/db";

export type UserSummary = {
  id: number;
  username: string;
  createdAt: Date;
  lastActive: Date | null;
  /** Seconds since lastActive, computed by the database (null if never active). */
  idleSeconds: number | null;
  attempts: number;
  correct: number;
  topicsStarted: number;
  topicsComplete: number;
  topicsWeak: number;
  openDoubts: number;
  writing: number;
  mocks: number;
  coding: number;
  cards: number;
};

const num = (v: unknown) => Number(v ?? 0);

export async function listUserSummaries(): Promise<UserSummary[]> {
  const rows = await sql`
    select u.id, u.username, u.created_at,
      a.n as attempts, a.correct, a.last as last_attempt,
      t.started, t.complete, t.weak,
      (select count(*) from doubts d where d.user_id = u.id and d.status = 'open') as open_doubts,
      (select count(*) from writing_submissions w where w.user_id = u.id and not w.is_draft) as writing,
      (select count(*) from mocks m where m.user_id = u.id and m.submitted_at is not null) as mocks,
      (select count(*) from coding_submissions c where c.user_id = u.id) as coding,
      (select count(*) from cards k where k.user_id = u.id) as cards,
      greatest(a.last,
        (select max(s.updated_at) from practice_sessions s where s.user_id = u.id),
        (select max(w.created_at) from writing_submissions w where w.user_id = u.id),
        (select max(m.started_at) from mocks m where m.user_id = u.id),
        (select max(p.updated_at) from topic_progress p where p.user_id = u.id)) as last_active
    from users u
    left join lateral (
      select count(*) as n, count(*) filter (where is_correct) as correct, max(created_at) as last
      from attempts where user_id = u.id
    ) a on true
    left join lateral (
      select count(*) filter (where state <> 'not_started') as started,
             count(*) filter (where state = 'complete') as complete,
             count(*) filter (where state = 'weak') as weak
      from topic_progress where user_id = u.id
    ) t on true
    order by last_active desc nulls last, u.created_at desc`;
  // idle time from the database clock, so pages never read the time while rendering
  const [{ now }] = await sql`select extract(epoch from now()) as now`;
  return rows.map((r) => ({
    id: num(r.id),
    username: String(r.username),
    createdAt: new Date(r.created_at as string),
    lastActive: r.last_active ? new Date(r.last_active as string) : null,
    idleSeconds: r.last_active ? Number(now) - new Date(r.last_active as string).getTime() / 1000 : null,
    attempts: num(r.attempts),
    correct: num(r.correct),
    topicsStarted: num(r.started),
    topicsComplete: num(r.complete),
    topicsWeak: num(r.weak),
    openDoubts: num(r.open_doubts),
    writing: num(r.writing),
    mocks: num(r.mocks),
    coding: num(r.coding),
    cards: num(r.cards),
  }));
}

export type UserDetail = {
  summary: UserSummary;
  settings: Record<string, unknown>;
  byMode: { mode: string; n: number; correct: number }[];
  byDay: { day: string; n: number; correct: number }[];
  topics: { nodeId: string; title: string; state: string; accuracy: number | null; updatedAt: Date }[];
  recentAttempts: { questionId: string; isCorrect: boolean; skipped: boolean; mode: string; timeMs: number; createdAt: Date }[];
  mocks: { id: string; kind: string; startedAt: Date; submittedAt: Date | null; score: Record<string, unknown> | null }[];
  writing: { taskId: string; createdAt: Date; total: number | null }[];
  coding: { problemId: string; language: string; verdict: string; createdAt: Date }[];
};

export async function getUserDetail(id: number): Promise<UserDetail | null> {
  const summary = (await listUserSummaries()).find((u) => u.id === id);
  if (!summary) return null;
  const [userRow] = await sql`select settings from users where id = ${id}`;
  const [byMode, byDay, topics, recent, mocks, writing, coding] = await Promise.all([
    sql`select mode, count(*) as n, count(*) filter (where is_correct) as correct from attempts where user_id = ${id} group by mode order by n desc`,
    sql`select to_char(date_trunc('day', created_at), 'YYYY-MM-DD') as day, count(*) as n, count(*) filter (where is_correct) as correct
        from attempts where user_id = ${id} and created_at > now() - interval '30 days' group by 1 order by 1`,
    sql`select p.node_id, coalesce(n.title, p.node_id) as title, p.state, p.rolling_accuracy, p.updated_at
        from topic_progress p left join syllabus_nodes n on n.id = p.node_id
        where p.user_id = ${id} and p.state <> 'not_started' order by p.updated_at desc limit 200`,
    sql`select question_id, is_correct, skipped, mode, time_ms, created_at from attempts where user_id = ${id} order by created_at desc limit 25`,
    sql`select id, kind, started_at, submitted_at, score from mocks where user_id = ${id} order by started_at desc limit 50`,
    sql`select s.task_id, s.created_at, s.scores from writing_submissions s where s.user_id = ${id} and not s.is_draft order by s.created_at desc limit 50`,
    sql`select problem_id, language, verdict, created_at from coding_submissions where user_id = ${id} order by created_at desc limit 50`,
  ]);
  const total = (scores: unknown) => {
    const s = scores as { total?: unknown } | null;
    return s && typeof s.total === "number" ? s.total : null;
  };
  return {
    summary,
    settings: (userRow?.settings ?? {}) as Record<string, unknown>,
    byMode: byMode.map((r) => ({ mode: String(r.mode), n: num(r.n), correct: num(r.correct) })),
    byDay: byDay.map((r) => ({ day: String(r.day), n: num(r.n), correct: num(r.correct) })),
    topics: topics.map((r) => ({ nodeId: String(r.node_id), title: String(r.title), state: String(r.state), accuracy: r.rolling_accuracy == null ? null : Number(r.rolling_accuracy), updatedAt: new Date(r.updated_at as string) })),
    recentAttempts: recent.map((r) => ({ questionId: String(r.question_id), isCorrect: !!r.is_correct, skipped: !!r.skipped, mode: String(r.mode), timeMs: num(r.time_ms), createdAt: new Date(r.created_at as string) })),
    mocks: mocks.map((r) => ({ id: String(r.id), kind: String(r.kind), startedAt: new Date(r.started_at as string), submittedAt: r.submitted_at ? new Date(r.submitted_at as string) : null, score: (r.score ?? null) as Record<string, unknown> | null })),
    writing: writing.map((r) => ({ taskId: String(r.task_id), createdAt: new Date(r.created_at as string), total: total(r.scores) })),
    coding: coding.map((r) => ({ problemId: String(r.problem_id), language: String(r.language), verdict: String(r.verdict), createdAt: new Date(r.created_at as string) })),
  };
}
