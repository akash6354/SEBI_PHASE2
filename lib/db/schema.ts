import {
  pgTable,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  real,
  serial,
  primaryKey,
  index,
  uniqueIndex,
  date,
} from "drizzle-orm/pg-core";

/* ---------- identity ---------- */

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  settings: jsonb("settings").$type<Record<string, unknown>>().notNull().default({}),
});

/* ---------- content (derived from /content by the seed script) ---------- */

export const syllabusNodes = pgTable("syllabus_nodes", {
  id: text("id").primaryKey(),
  track: text("track").notNull(),
  parentId: text("parent_id"),
  title: text("title").notNull(),
  weight: real("weight").notNull().default(0),
  tier: text("tier").notNull(), // core | supporting | extended
  isLeaf: boolean("is_leaf").notNull().default(true),
  prerequisites: text("prerequisites").array().notNull().default([]),
  subconcepts: jsonb("subconcepts").$type<{ id: string; title: string }[]>().notNull().default([]),
  applicableTypes: text("applicable_types").array().notNull().default([]),
  applicableLanguages: text("applicable_languages").array().notNull().default([]),
  order: integer("order").notNull().default(0),
  description: text("description").notNull().default(""),
  keyPoints: text("key_points").array().notNull().default([]),
});

export const lessons = pgTable("lessons", {
  nodeId: text("node_id").primaryKey(),
  mdxPath: text("mdx_path").notNull(),
  sections: jsonb("sections").$type<{ id: string; title: string; kind: string; subconcepts: string[] }[]>().notNull(),
  workedExamples: integer("worked_examples").notNull().default(0),
  version: text("version").notNull(),
});

export const questionTemplates = pgTable("question_templates", {
  id: text("id").primaryKey(),
  nodeIds: text("node_ids").array().notNull(),
  type: text("type").notNull(),
  difficulty: text("difficulty").notNull(),
  languages: text("languages").array().notNull(),
  modulePath: text("module_path").notNull(),
  version: text("version").notNull(),
});

export type QuestionOption = {
  id: string;
  text: string;
  isCorrect: boolean;
  misconceptionTag: string | null;
  whyWrong: string | null;
};

export const questions = pgTable(
  "questions",
  {
    id: text("id").primaryKey(),
    groupId: text("group_id").notNull(), // language variants of the same concept share a group
    nodeIds: text("node_ids").array().notNull(),
    subconceptTags: text("subconcept_tags").array().notNull(),
    type: text("type").notNull(),
    difficulty: text("difficulty").notNull(),
    language: text("language"), // null for language-neutral questions
    stem: text("stem").notNull(),
    code: text("code"),
    options: jsonb("options").$type<QuestionOption[]>().notNull(),
    explanation: text("explanation").notNull(),
    watchedVars: text("watched_vars").array().notNull().default([]),
    lineTags: jsonb("line_tags").$type<Record<string, string>>().notNull().default({}),
    trace: jsonb("trace").$type<unknown>(),
    misconceptionTargets: text("misconception_targets").array().notNull().default([]),
    source: text("source").notNull(), // template | authored
    templateId: text("template_id"),
    seed: integer("seed"),
    params: jsonb("params").$type<Record<string, unknown>>(),
    verified: boolean("verified").notNull().default(false),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    verificationLog: jsonb("verification_log").$type<unknown>(),
    status: text("status").notNull().default("active"), // active | hidden | review
    contentHash: text("content_hash").notNull(),
  },
  (t) => [
    index("questions_type_idx").on(t.type, t.difficulty),
    index("questions_status_idx").on(t.status, t.verified),
  ],
);

export const flashcards = pgTable("flashcards", {
  id: text("id").primaryKey(),
  nodeId: text("node_id").notNull(),
  front: text("front").notNull(),
  back: text("back").notNull(),
  tags: text("tags").array().notNull().default([]),
});

/* ---------- learner activity ---------- */

export const attempts = pgTable(
  "attempts",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    questionId: text("question_id").notNull(),
    chosenOption: text("chosen_option"),
    isCorrect: boolean("is_correct").notNull(),
    skipped: boolean("skipped").notNull().default(false),
    notSure: boolean("not_sure").notNull().default(false),
    confidence: text("confidence"), // sure | fifty | guess
    timeMs: integer("time_ms").notNull().default(0),
    mode: text("mode").notNull(), // learn | gauntlet | review | weak | doubts | custom | mock | sprint | weekly | check
    sessionId: text("session_id"),
    misconceptionTag: text("misconception_tag"),
    nodeIds: text("node_ids").array().notNull().default([]),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    clientId: text("client_id").notNull(),
  },
  (t) => [
    uniqueIndex("attempts_client_idx").on(t.userId, t.clientId),
    index("attempts_user_time_idx").on(t.userId, t.createdAt),
  ],
);

export const seenInstances = pgTable(
  "seen_instances",
  {
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    questionId: text("question_id").notNull(),
    firstSeenAt: timestamp("first_seen_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.questionId] })],
);

export const doubts = pgTable(
  "doubts",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    questionId: text("question_id").notNull(),
    nodeId: text("node_id").notNull(),
    attemptClientId: text("attempt_client_id"),
    chosenOption: text("chosen_option"),
    correctOption: text("correct_option"),
    timeMs: integer("time_ms").notNull().default(0),
    confidence: text("confidence"),
    mode: text("mode").notNull(),
    kind: text("kind").notNull(), // wrong | skipped | not_sure
    misconceptionTag: text("misconception_tag"),
    userReason: text("user_reason"),
    notes: text("notes").notNull().default(""),
    aiThread: jsonb("ai_thread").$type<{ role: "user" | "assistant"; content: string }[]>().notNull().default([]),
    status: text("status").notNull().default("open"), // open | resolved
    resolveProgress: jsonb("resolve_progress").$type<{ questionId: string; day: string }[]>().notNull().default([]),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  },
  (t) => [index("doubts_user_idx").on(t.userId, t.status)],
);

export const topicProgress = pgTable(
  "topic_progress",
  {
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    nodeId: text("node_id").notNull(),
    state: text("state").notNull().default("not_started"),
    lessonProgress: jsonb("lesson_progress")
      .$type<{ sectionsOpened: string[]; examplesStepped: string[] }>()
      .notNull()
      .default({ sectionsOpened: [], examplesStepped: [] }),
    coverage: jsonb("coverage").$type<Record<string, unknown>>().notNull().default({}),
    rollingAccuracy: real("rolling_accuracy"),
    fsrs: jsonb("fsrs").$type<Record<string, unknown> | null>(),
    dueAt: timestamp("due_at", { withTimezone: true }),
    suspect: boolean("suspect").notNull().default(false),
    weakReasons: jsonb("weak_reasons").$type<string[]>().notNull().default([]),
    weakFocus: jsonb("weak_focus").$type<{ subconcepts: string[]; misconceptions: string[]; types: string[] }>(),
    /** When the state last changed: weak triggers only count evidence gathered since then. */
    stateChangedAt: timestamp("state_changed_at", { withTimezone: true }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.nodeId] })],
);

export const cards = pgTable(
  "cards",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    cardType: text("card_type").notNull(), // flashcard | doubt
    refId: text("ref_id").notNull(),
    fsrs: jsonb("fsrs").$type<Record<string, unknown>>().notNull(),
    dueAt: timestamp("due_at", { withTimezone: true }).notNull(),
  },
  (t) => [uniqueIndex("cards_ref_idx").on(t.userId, t.cardType, t.refId)],
);

export const sessions = pgTable("practice_sessions", {
  id: text("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  mode: text("mode").notNull(),
  nodeId: text("node_id"),
  state: jsonb("state").$type<Record<string, unknown>>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
});

/* ---------- writing lab ---------- */

export const writingTasks = pgTable("writing_tasks", {
  id: text("id").primaryKey(),
  kind: text("kind").notNull(), // essay | precis | comprehension | drill
  content: jsonb("content").$type<Record<string, unknown>>().notNull(),
  nodeIds: text("node_ids").array().notNull(),
});

export const writingSubmissions = pgTable("writing_submissions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  taskId: text("task_id").notNull(),
  text: text("text").notNull(),
  wordCount: integer("word_count").notNull(),
  wpm: real("wpm"),
  scores: jsonb("scores").$type<Record<string, unknown>>(),
  feedback: jsonb("feedback").$type<Record<string, unknown>>(),
  checks: jsonb("checks").$type<Record<string, unknown>>(),
  version: integer("version").notNull().default(1),
  parentSubmissionId: integer("parent_submission_id"),
  isDraft: boolean("is_draft").notNull().default(false),
  clientId: text("client_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Writing-lab drill answers (Track E evidence, D-040). Append-only; dedupes on client_id like attempts. */
export const englishDrillAttempts = pgTable(
  "english_drill_attempts",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    drillId: text("drill_id").notNull(),
    nodeId: text("node_id").notNull(),
    correct: boolean("correct"), // null for open drills (self-checked against the model answer)
    clientId: text("client_id").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("english_drill_client_idx").on(t.userId, t.clientId),
    index("english_drill_user_node_idx").on(t.userId, t.nodeId),
  ],
);

export const grammarErrors = pgTable("grammar_errors", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  category: text("category").notNull(),
  original: text("original").notNull(),
  corrected: text("corrected").notNull(),
  submissionId: integer("submission_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ---------- mocks, plans, coding, issues ---------- */

export const mocks = pgTable("mocks", {
  id: text("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  kind: text("kind").notNull(), // paper1 | paper2 | weekly | coding
  configSnapshot: jsonb("config_snapshot").$type<Record<string, unknown>>().notNull(),
  questionIds: text("question_ids").array().notNull(),
  answers: jsonb("answers").$type<Record<string, unknown>>().notNull().default({}),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  submittedAt: timestamp("submitted_at", { withTimezone: true }),
  score: jsonb("score").$type<Record<string, unknown>>(),
  analysis: jsonb("analysis").$type<Record<string, unknown>>(),
});

export const dailyPlans = pgTable(
  "daily_plans",
  {
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    date: date("date").notNull(),
    items: jsonb("items").$type<unknown[]>().notNull(),
    completed: jsonb("completed").$type<Record<string, boolean>>().notNull().default({}),
  },
  (t) => [primaryKey({ columns: [t.userId, t.date] })],
);

export const codingProblems = pgTable("coding_problems", {
  id: text("id").primaryKey(),
  nodeIds: text("node_ids").array().notNull(),
  title: text("title").notNull(),
  difficulty: text("difficulty").notNull(),
  statement: text("statement").notNull(),
  constraints: text("constraints").notNull(),
  samples: jsonb("samples").$type<{ input: string; output: string; explanation?: string }[]>().notNull(),
  hiddenTests: jsonb("hidden_tests").$type<{ input: string; output: string }[]>().notNull(),
  timeLimitMs: integer("time_limit_ms").notNull().default(2000),
  memoryLimitMb: integer("memory_limit_mb").notNull().default(256),
  starter: jsonb("starter").$type<Record<string, string>>().notNull().default({}),
  verified: boolean("verified").notNull().default(false),
});

export const codingSubmissions = pgTable("coding_submissions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  problemId: text("problem_id").notNull(),
  language: text("language").notNull(),
  code: text("code").notNull(),
  verdict: text("verdict").notNull(),
  details: jsonb("details").$type<Record<string, unknown>>(),
  mockId: text("mock_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const issueReports = pgTable("issue_reports", {
  id: serial("id").primaryKey(),
  questionId: text("question_id").notNull(),
  userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
  kind: text("kind").notNull(), // wrong_answer | unclear | typo | other
  note: text("note").notNull().default(""),
  status: text("status").notNull().default("open"), // open | approved | edited | rejected
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const appConfig = pgTable("app_config", {
  key: text("key").primaryKey(),
  value: jsonb("value").$type<unknown>().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
