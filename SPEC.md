# Build Spec: "DryRun" — SEBI Grade A (IT Stream) Phase 2 Preparation Web App

> Save this file as `SPEC.md` in the repo root. It is the single source of truth for what to build.

---

## 0. How you (Claude Code) should work

- Read this entire document before writing any code.
- Build milestone by milestone (Section 15). At the end of each milestone: run all tests, run `content:verify` and `content:stats`, write a short summary of what is done and what is next, then continue to the next milestone unless I say stop.
- In Milestone 0, create a `CLAUDE.md` that condenses the non-negotiable rules of this spec (identity model, verification rules, syllabus strictness, content definition of done, engineering rules) so they persist across sessions.
- When something is ambiguous, choose the option that best serves **one learner preparing for a full year who must be able to rely on this app to clear the exam**. Record the decision in `docs/DECISIONS.md` and keep going.
- Never invent exam facts. Everything about the exam pattern lives in one editable config (Section 3).
- Content (lessons, questions, passages) lives in the repo as files and is the source of truth. The database is derived from it by a seed script.

---

## 1. Purpose and the core learning loop

This app is for one user (me) for about a year, and may be made public later. It must let me learn the **entire** SEBI Grade A IT stream Phase 2 syllabus, both **Paper 1 (English descriptive)** and **Paper 2 (IT)**, strictly by the syllabus, so that I can solve any question that appears in the exam. It must contain enough questions for a full year of daily practice without repetition.

**The core loop. Everything else supports this:**

1. **Teach** a topic fully (lesson, worked examples, visual step-throughs, traps).
2. **Ask every kind of question** the topic can produce: every question type, every difficulty, many variants.
3. **Mark the topic Complete** only when the mastery rule is met (Section 6.5).
4. Any question I get wrong, skip, or mark "not sure" goes into **Doubts**, with the reason I got it wrong.
5. A topic becomes **Weak** when mistakes cross a threshold. The app re-teaches the exact part I'm missing, retests me, and returns the topic to Complete.
6. Complete topics come back for **spaced reviews**. Failing a review makes the topic Weak again.

**Priorities, in order:** correctness of content > syllabus coverage > question volume > learning features > polish.
**Security is explicitly NOT a priority.** Do not add auth, rate limits, CSRF tokens, captchas or similar.

**Everything is open.** No content is locked. I can study any topic, take any test, or use any mode at any time. Prerequisites only drive *recommendations*, never locks.

---

## 2. Identity: username only

- No password, no OTP, no email, no OAuth, no sign-up form.
- The first screen asks for a **username** only. Entering it creates the user if new, or loads the existing user's data.
- Username rules: trimmed, case-insensitive (store lowercase), 3–32 characters, `[a-z0-9_-]`.
- The session **never expires**: set a cookie with a ~10-year expiry and mirror the username in `localStorage`. Never log the user out automatically.
- Typing the same username on any device (phone, laptop, installed PWA) gives the same progress. All user data is keyed by `user_id`.
- Show the current username in the header. Settings has a "Switch user" button that clears the cookie and returns to the username screen.
- Multiple devices at once must work. Attempts are append-only records, so merging is trivial.
- Put all identity logic in a single module (`lib/identity.ts`) so real auth could be added later without touching features.
- Everything associated with a username is saved server-side: progress, attempts, doubts, notes, writing submissions, settings, plans, mocks and analytics.
- Provide **Export my data** (JSON) and **Import** in Settings as a backup for a year-long journey.

---

## 3. Exam configuration (editable, never hard-coded)

Create `config/exam.config.json` plus a Settings screen to edit it. Mocks, score projection, the daily plan, analytics and cutoff checks all read from this config.

**Defaults (from public information as of Dec 2026; I will verify them against the next official SEBI notification):**

**Phase 2, Paper 1: English (Descriptive), common to all streams**
- Essay 30 marks, Précis 30 marks, Comprehension 40 marks = 100 marks
- 60 minutes, answers typed online
- Weightage 1/3 of Phase 2; sectional cutoff 30%

**Phase 2, Paper 2: Information Technology stream**
- The February 2026 sitting was reported as **100 MCQs** on logic flow, debugging, syntax, dry-run outputs and data analysis.
- Earlier years (2021–2024) used a **3-hour online programming test with 5 problems** of varying complexity (C/C++/Java/Python).
- Some coaching sources list 70 MCQs + 3 descriptive questions. Unconfirmed.
- Default: 100 MCQs, 1 mark each, negative marking 0.25 per wrong answer, duration 120 minutes (editable).
- Weightage 2/3 of Phase 2; sectional cutoff 40%; aggregate cutoff 50%.

**Paper 2 syllabus weightage:** Data Structures 40%, Algorithms 30%, Object-Oriented Programming 20%, String Manipulation 10%.

**The config must support:** papers, sections, marks per section, number of questions, durations, negative marking, sectional and aggregate cutoffs, paper weights, offered programming languages, and mock formats (`mcq`, `coding`, `mixed`, `mcq+descriptive`). A pattern change must be a config edit, not a code change.

---

## 4. Platform: web app, installable as a PWA

- It is a **web app** first. Open it in any browser.
- It must be **installable as a PWA** on Android, iOS and desktop (Chrome/Edge "Install app"). The installed desktop PWA *is* the desktop app. No Electron or Tauri.
- Full manifest, icons (maskable), splash screen, theme colour, standalone display.
- Offline support (Section 14): the app shell, lessons and downloaded question packs work offline; attempts made offline sync when back online.
- Mobile-first, fully responsive, dark mode by default with a light-mode toggle.

---

## 5. Tech stack

- **Next.js** (latest stable, App Router) + **TypeScript (strict)** + React
- **Tailwind CSS** + **shadcn/ui**
- **PostgreSQL 16** + **Drizzle ORM**; enable `pg_trgm` for near-duplicate detection
- **Piston** (self-hosted in Docker) for code execution, with **C (gcc), C++ (g++), Java, Python 3** installed. Script the runtime installation in `scripts/setup-piston`. Used by: (a) the content verification pipeline, (b) coding practice mode, (c) the "Run it yourself" playground on any code question.
- **Shiki** for syntax highlighting; **CodeMirror 6** (or Monaco) for code editing in coding mode
- **ts-fsrs** for spaced repetition
- **Serwist** (`@serwist/next`) for the service worker; **Dexie** (IndexedDB) for offline storage and the sync queue
- **Anthropic API** (`@anthropic-ai/sdk`), with the model set by env var `ANTHROPIC_MODEL` (default `claude-sonnet-5-5`). Used at runtime only for Paper 1 grading, explain-back grading and the AI tutor. **The app must remain fully usable without an API key**, with graceful fallbacks (Section 7.4).
- **Recharts** for analytics
- **Vitest** for engine, generator and verifier tests; **Playwright** for key user flows
- **docker-compose** with `app`, `postgres` and `piston`. `docker compose up` must run everything locally, and the same setup must run on a single VPS.
- Provide `.env.example` and a clear `README.md`.

---

## 6. Learning engine (Paper 2 and shared)

### 6.1 Syllabus map: strict

Every lesson, question, flashcard, passage and drill must map to at least one syllabus node. **No orphan content.** Store the map in `content/syllabus/*.yaml`.

Each node has: `id`, `track`, `title`, `parent`, `weight`, `tier` (`core` | `supporting` | `extended`), `prerequisites[]`, `subconcepts[]` (fine-grained concept tags used for diagnosis), `applicableQuestionTypes[]`, `applicableLanguages[]` and `recommendedOrder`.

- `core` = explicitly in the SEBI syllabus.
- `supporting` = not listed but required to answer syllabus questions (for example language semantics for output questions).
- `extended` = beyond the syllabus, **hidden and off by default**, with a toggle in Settings.

The full map is in **Appendix A**. Build all nodes in Milestone 1, even before their content exists.

### 6.2 Topic states

`not_started` → `learning` → `complete` ⇄ `weak`

- "Review due" is a derived flag on `complete` topics (from FSRS).
- State transitions live in one pure, fully unit-tested module (`lib/engine/state.ts`).

### 6.3 Lesson structure (every leaf node)

1. What you'll be able to do (objectives)
2. Concept explanation in simple English, examples first
3. **Interactive visual step-through** where relevant (see visualizers below)
4. 3–6 **worked examples**, each with a line-by-line trace the learner steps through
5. **Language differences** (C / C++ / Java / Python) where behaviour differs
6. **Traps**: the common mistakes and the misconceptions behind them
7. Complexity summary where relevant
8. **Cheat sheet**: a one-screen summary used later for revision
9. 3–5 quick "check yourself" questions

Lessons are MDX files in `content/lessons/<node-id>.mdx` and may embed visualizer components.

**Reusable visualizers**, driven by trace JSON: `ArrayViz`, `MatrixViz`, `LinkedListViz`, `StackViz`, `QueueViz` (including circular queue), `TreeViz`, `HeapViz` (tree plus array view), `HashTableViz` (chaining and probing), `RecursionTreeViz`, `DPTableViz`, `StringPointerViz` (for KMP and sliding windows), `CallStackViz` and `VariableTableViz`. Each needs play, pause, step forward and step back controls.

### 6.4 Paper 2 question types

All MCQs have 4 options and a single correct answer unless the type says otherwise. Each question can also be answered "I don't know" (skip, no negative marking, goes to Doubts).

1. **Output prediction**: what does this code print?
2. **Trace state**: the value of a variable after line *k*, the array after pass *k*, the stack contents after operation *k*, the tree after insertions or deletions
3. **Bug finding / debugging**: which line causes the wrong result, or why the code fails
4. **Error classification**: compile error vs runtime error vs infinite loop vs runs fine. These options may be correct **only** when verified by execution.
5. **Syntax**: which snippet compiles, or spot the syntax error
6. **Fill the missing line**: which line completes the code correctly
7. **What does this function compute**
8. **Logic flow**: how many times a loop or recursive call runs, branch outcomes
9. **Complexity**: time and space complexity, recurrence relations
10. **Data analysis**: code that operates on a small dataset (a list of records, JSON, a 2D array or CSV-like rows) to filter, aggregate, group, sort by key or join; predict the result
11. **Code equivalence**: which snippets produce the same output
12. **Concept / theory**: properties, definitions, comparisons (e.g. stable vs unstable sort, overloading vs overriding)
13. **Coding problem**: write the code; run against hidden tests (coding mode only)

Questions with code have **language variants** (C, C++, Java, Python) sharing the same concept. Language-specific questions (e.g. the Java string pool, C++ object slicing, Python mutable default arguments) exist only in their language. The user picks preferred languages in Settings; the default is all four.

### 6.5 Coverage matrix, Topic Gauntlet and the completion rule

- Each leaf node has a **coverage matrix**: applicable question types × difficulty (`easy`, `medium`, `hard`, `exam_plus`). The topic page shows it as a grid.
- **Topic Gauntlet** is the "ask all possible questions" mode. It walks through every cell of the matrix and serves fresh variants. When I miss a question, it records a doubt and **re-queues a fresh variant targeting the same misconception** later in the same gauntlet, until I answer it correctly.
- **Default completion rule** (configurable in Settings):
  - All lesson sections opened, and all worked examples stepped through
  - Every applicable (type × difficulty) cell has at least 2 correct answers in at least one preferred language
  - At least 80% accuracy over the gauntlet's last 30 answers
  - At least 1 `hard` question answered correctly for each applicable type
  - Every misconception missed during the gauntlet has been answered correctly on a fresh variant
- When the rule is met, the topic becomes `complete` and enters spaced review.

### 6.6 Doubts

- A question goes to Doubts when I answer it wrong, choose "I don't know", or mark it "not sure" after answering.
- A doubt stores: the question instance, my answer, the correct answer, time taken, confidence tag, mode, timestamp, the **misconception tag** (Section 9.3: each wrong option carries one, so choosing it tells us *why* I got it wrong), an optional user-chosen reason (`concept gap`, `trace slip`, `language trap`, `misread`, `careless`, `time pressure`), my notes, and AI tutor conversation history.
- **Resolution rule:** answer **2 fresh variants** targeting the same concept, type and misconception correctly, on **2 different days**. Re-answering the identical question does not count.
- Resolved doubts stay in history and become spaced-review cards.
- A Doubts page with filters (topic, track, reason, misconception, age, status) and a **"Practice my doubts"** mode.

### 6.7 Weak detection and targeted re-teaching

**Default weak triggers** (configurable):
- Rolling accuracy over the last 20 attempts in the node falls below 65%, OR
- 3 or more open doubts with the same misconception tag in the node within 14 days, OR
- A failed spaced review (below 70% on the review quiz)

Provide a **"Strict weak mode"** toggle in Settings: when on, any single wrong answer marks the topic weak.

**When a topic is weak:**
1. Show only the lesson sections and worked examples mapped to the failing subconcepts or misconceptions, not the whole lesson.
2. Run a mini-gauntlet (15 or more questions focused on the failing types and misconceptions; pass at 80% or above).
3. Return the topic to `complete` with a short review interval.

**Prerequisite back-propagation:** if the misconceptions behind a weak topic belong to a prerequisite node (e.g. BST errors tagged `recursion-base-case`), mark that prerequisite "suspect" and schedule a short diagnostic quiz on it.

### 6.8 Spaced review

- Use FSRS at two levels: **topics** (review quizzes of 10–15 mixed questions) and **cards** (resolved doubts and flashcards).
- Reviews always use fresh variants.
- Failing a topic review marks the topic weak.

### 6.9 Guided trace mode and finding the exact mistake

- On any code question, **Trace mode** lets me fill a variable table line by line (watched variables are defined per question). The app checks each cell against the recorded execution trace and highlights the first wrong cell.
- **Finding the first divergence:** when I get an output or trace question wrong, I can enter my trace (or walk through it guided). The app finds the **first line where my trace differs from the real one** and maps that line to its **line-level concept tag**, for example "line 4: post-increment evaluated before use". It then links to the 2-minute lesson section for that tag.
- Every code question stores `lineTags` (a line number → subconcept tag map), so this works across all content.

### 6.10 Confidence tagging and negative-marking analytics

- Before or while submitting, I can tag an answer **Sure / 50-50 / Guess** (keys `S`, `F`, `G`).
- Analytics show my real accuracy for each tag and the **net mark effect of guessing** under the configured negative marking, and recommend whether to attempt 50-50s and guesses.

### 6.11 Explain-back

- For key concepts, I type an explanation in my own words.
- With an API key, the AI grades it against the node's key-points list. Without a key, I self-check against that list.

---

## 7. Paper 1: Writing Lab (English descriptive)

### 7.1 Skill tree (these are syllabus nodes too; see Appendix A, Track E)

Grammar and usage → vocabulary → sentence craft → paragraph craft → essay → précis → comprehension. Each skill has a lesson, drills and full tasks, and uses the same topic states, doubts, weak logic and spaced review as Paper 2.

### 7.2 Exam-like editor

- Plain text area with `spellcheck="false"`, autocorrect and autocomplete off, and paste from the passage disabled (toggleable)
- Live word count with target and limit indicators
- Section timers matching the config (essay / précis / comprehension within 60 minutes)
- Autosave every few seconds (server-side, with offline queueing)
- Typing-speed tracker (words per minute under exam conditions), with trend over time

### 7.3 Feedback and the rewrite loop

**AI grading** (with an API key), using a fixed rubric stored in content and editable:
- **Essay (30):** content and relevance 10, structure and organization 6, grammar and language 8, vocabulary and style 3, word-limit discipline and conclusion 3
- **Précis (30):** main points captured 12, conciseness (about 1/3 of the passage) 6, own words with no lifting 5, language 5, title 2
- **Comprehension (40):** per-question marks from the content file, judged on accuracy, completeness, own words and language
- Use temperature 0 and structured JSON output: per-criterion score with justification, inline corrections `{original, corrected, category, explanation}`, strengths, top 3 improvements, and a model rewrite.
- **Calibration:** store 10 or more reference answers per task type with target scores. `npm run grader:calibrate` reports how far the grader's scores deviate from the targets.

**Deterministic checks** (always on, no API needed):
- Word count vs target
- Précis compression ratio
- **Lifted-phrase detection** (overlapping runs of 5 or more words with the passage)
- Title present
- Repeated words, very long sentences, passive-voice count

**Rewrite loop:** after feedback, I rewrite. The app re-grades and shows the score change and a diff between versions. All versions are saved.

**Grammar error log:** every correction is categorized (articles, prepositions, tense, subject–verb agreement, parallelism, punctuation, modifiers, word choice, and so on). Categories feed weak detection, and the app generates **"fix your own sentence"** drills from my actual mistakes.

### 7.4 Fallback without an API key

The app shows a rubric checklist for self-grading, the model answer, a key-points list and all deterministic checks. Everything else works.

### 7.5 Paper 1 drills

- Sentence correction and error spotting
- Fill-in-the-blank (prepositions, articles, tenses)
- Vocabulary in context and collocations
- Paraphrasing, with an overlap check
- Concision: cut this sentence by 40%
- Main-idea identification
- 5-minute essay outlines
- Intro-only and conclusion-only writing
- Précis-in-steps: mark key points → compress → write → title

### 7.6 Knowledge bank for essays

Short cards on themes likely in essays: Indian economy, capital markets, SEBI's role and investor protection, financial inclusion, fintech and digital payments, cyber security in finance, AI and technology in markets, ESG and climate finance, corporate governance, inflation and monetary policy, the Union Budget, the startup ecosystem, and data privacy.

Cards focus on **arguments, angles and examples**. Any specific figure must include its source, or the card is flagged `needs_review`.

---

## 8. Practice modes

1. **Learn path**: syllabus order recommended by prerequisites and weightage (never locked)
2. **Topic Gauntlet**: Section 6.5
3. **Daily Plan**: Section 10
4. **Weekly Test**: mixed test on a configurable day (default Sunday)
5. **Custom practice**: filter by track, topic, question type, difficulty, language, unseen only, wrong before, or doubts only
6. **Full mock exam**:
   - Paper 2 and Paper 1 in the exact configured format
   - Exam UI with a question palette, mark-for-review, a timer and no feedback until submit
   - Then a detailed analysis: score with negative marking, cutoff check, time per question, mistakes by misconception, and a recommended topic list
7. **Coding mode** (backup in case the pattern returns to a coding test):
   - Problems with statement, constraints, sample I/O and hidden tests, run through Piston with time and memory limits
   - Verdicts: Accepted, Wrong Answer, Time Limit Exceeded, Runtime Error, Compile Error
   - A 3-hour, 5-problem mock with configurable difficulty mix
8. **Speed sprints**: 10 questions against a target pace
9. **Revision**:
   - Cheat sheets per node
   - A master complexity table
   - A language-traps compendium
   - Flashcards (FSRS)
   - A "my mistakes this week" sheet
   - Print-friendly CSS for all revision pages
10. **AI tutor** ("Ask about this"): available on any lesson section or question. It is grounded in the question, code, trace, explanation and lesson section, streams its replies, and saves the conversation to the doubt's notes. It is disabled gracefully without an API key.

---

## 9. Content system and volume

### 9.1 Storage

```
content/
  syllabus/*.yaml              # the syllabus map (Appendix A)
  lessons/<node-id>.mdx
  questions/<node-id>/*.json   # authored, banked questions
  templates/<node-id>/*.ts     # parametric generators
  coding/<node-id>/*.json      # coding problems + tests
  english/
    essays/*.json  precis/*.json  comprehension/*.json
    drills/*.json  rubrics/*.json  calibration/*.json
  knowledge/*.json
  flashcards/<node-id>.json
```

Validate every content file against a Zod schema. `npm run seed` loads content into the database and is idempotent.

### 9.2 Parametric generators (the backbone of question volume)

- Each template is a TypeScript module: `generate(seed) → { code: {c, cpp, java, python}, stem, watchedVars, lineTags, params }`.
- A question instance is identified by `templateId + seed`, so it is deterministic and reproducible.
- The **correct answer is never written by hand or by an AI. It is obtained by running the code in Piston.**
- **Wrong options come from mutation operators.** Each operator produces a mutated program, which is also executed to get a realistic wrong output. Every wrong option stores the **misconception tag** of the mutation that produced it. Mutation operators to implement:
  - Off-by-one in loop bounds; `<` vs `<=`
  - Pre-increment vs post-increment
  - Integer vs floating-point division; modulo with negative numbers
  - Precedence or associativity misread
  - Short-circuit evaluation ignored
  - Missing `break` in a `switch`
  - Aliasing vs copy; shallow vs deep copy
  - Static vs instance member
  - Overload vs override resolution
  - Assuming strings are mutable
  - 0-based vs 1-based indexing
  - Recursion base-case shift
  - Wrong traversal order
  - Stable vs unstable sort
  - Wrong partition boundary
  - Heap index arithmetic (parent/child)
  - Circular-queue modulo forgotten
  - Hash probe step wrong
- Wrong options must be distinct from the correct answer and from each other. If fewer than 3 distinct wrong options exist, use verified alternatives (e.g. "Compile error") only when they are plausible and verifiably wrong.

### 9.3 Verification pipeline (non-negotiable)

`npm run content:verify` must pass before any question can be served. Each question has `verified: true` plus a `verifiedAt` timestamp and a verification log.

**Code questions:**
- Run the code in Piston for every language variant and match the stored answer.
- Run it **3 times**; reject nondeterministic output.
- For C/C++: compile with `-Wall -Wextra -fsanitize=undefined,address`. **Reject anything with undefined, unspecified or implementation-defined behaviour** (e.g. `i++ + ++i`, uninitialized reads, signed overflow unless that is the point and is defined). Assume 64-bit Linux, 4-byte `int` and gcc, and state this in the question metadata.
- Java: use the `Main` class convention.
- Timeouts count as "infinite loop" only when the question is explicitly about that.

**Theory questions:**
- Verify with **two independent blind passes** (the answer key hidden from the second pass). Keep the question only if both agree with the key; otherwise send it to the review queue.

**For every question:**
- Explanation present; every wrong option has a "why this is wrong" note
- At least one syllabus node and at least one subconcept tag
- Near-duplicate check using `pg_trgm` similarity on normalized stems and code

**Traces:**
- Python: record with a `sys.settrace` harness that emits JSON (line, watched locals) per step, run inside Piston.
- C/C++/Java: the generator emits an instrumented variant that prints watched variables after each tagged line. Verify that the plain variant's output equals the instrumented variant's output once trace lines are stripped.

### 9.4 Authored (banked) questions

- Write banked questions directly as JSON files, topic by topic, across sessions.
- Optionally provide `npm run content:generate:llm`, which uses the Anthropic **Message Batches API** to draft questions to a strict JSON schema. **All drafts go through the same verification pipeline.**
- All text must be **original**. Do not copy from coaching sites, books or previous papers. Imitating the *style* of past questions is fine.

### 9.5 Volume targets (tracked by `content:stats`)

**Paper 2:**
- 150 or more leaf nodes
- At least **40 verified banked questions per leaf** (6,000+ total) covering every applicable type × difficulty, and the preferred languages where applicable
- At least **2 parametric templates per leaf** (300+), each able to produce at least 50 distinct verified instances
- Pre-generate and verify an **instance pool of at least 20,000**, so the app works without live Piston calls and offline. Top up with `npm run content:pool`.
- At least **150 coding problems** mapped to nodes, with at least 10 hidden tests each
- 10 or more flashcards per leaf

**Paper 1:**
- 300 or more essay topics with outline hints, and 30 model essays
- 200 or more **original** précis passages (length configurable, default 300–450 words), each with a model précis, key-points list and title
- 200 or more **original** comprehension passages with 4–6 questions each, plus model answers and marks
- 1,500 or more grammar and vocabulary drill items
- 150 or more knowledge cards
- 10 or more calibration answers per task type

**No-repeat guarantee:** the app tracks every question instance seen per user and does not repeat an instance until the pool for that cell is exhausted. It should practically never run out, thanks to the templates. Show a "fresh questions remaining" estimate per topic.

### 9.6 Coverage report: `npm run content:stats`

Outputs a table per node with:
- Lesson complete (yes/no)
- Banked question count by type × difficulty × language
- Template count and pool size
- Flashcards and cheat sheet present
- Gaps highlighted

It also shows Paper 1 counts, and totals vs targets. The same report is visible at `/admin/content`. This report drives content work: always fill the biggest gaps in high-weightage tracks first.

### 9.7 Review queue and issue reports

- Every question has a **"Report issue"** button (wrong answer, unclear wording, typo, other).
- `/admin` (no auth) shows the review queue, issue reports, content stats and the config editor.
- A reported question is hidden from practice until I approve, edit or reject it.

---

## 10. Year plan and daily plan

### 10.1 Year plan

Settings take the **exam date** and **daily study minutes**. The app computes phases automatically (editable):

- **Learn (~50%)**: language core first, then DS / Algorithms / OOP / Strings interleaved by prerequisites and weightage; English foundations run in parallel
- **Strengthen (~25%)**: mixed sets, weak topics, drive Doubts toward zero, timed practice
- **Exam mode (~25%)**: full mocks 1–2 times a week, analysis, revision sheets, speed sprints

### 10.2 Daily Plan (my daily practice set)

Generated each day in this priority order, fitted to the time budget:

1. Due spaced reviews
2. Doubts due for a retest
3. Weak-topic re-teaching and mini-gauntlets
4. New learning (next recommended nodes; time split follows syllabus weightage)
5. One English task (rotating essay / précis / comprehension) plus a grammar drill built from my own errors
6. One speed sprint

**Other plan features:**
- Streaks and a calendar heatmap
- Progress against the year plan ("on track / behind by N topics")
- The exam countdown always visible on the dashboard

---

## 11. Analytics and readiness

- **Readiness score:** syllabus mastery weighted by weightage, recent mock scores vs cutoffs, review retention and doubt backlog
- **Projected Phase 2 score:** (1/3 × Paper 1 %) + (2/3 × Paper 2 %) from recent mocks, with pass/fail against each sectional cutoff and the aggregate cutoff
- **Accuracy** by track, topic, question type, language and difficulty
- **Time** per question vs target pace
- **Confidence calibration** and net negative-marking effect
- **Mistakes** by misconception and by reason
- **Writing:** score trends per task type, error categories over time, typing speed
- **Syllabus coverage:** percentage complete, weak and not started, by track and weightage

---

## 12. Screens

1. **Username screen**: one input and a "Start" button; nothing else
2. **Dashboard**: countdown, readiness, projected score vs cutoffs, today's plan, due reviews, open doubts, weak topics, streak, and a "Continue" button
3. **Syllabus map**: tree view (with an optional graph view) coloured by state, with weightage shown
4. **Topic page**: lesson tabs, coverage matrix grid, Gauntlet button, doubts for this topic, and the cheat sheet
5. **Question player**:
   - Highlighted code with a language toggle
   - Options with keyboard shortcuts `1–4`, `0` = I don't know, confidence keys, and a timer
   - After answering: explanation, "why the others are wrong", a trace replay with a visualizer, Trace mode, Run it yourself, Ask AI, Add note, Report issue
6. **Doubts page** and **Practice my doubts**
7. **Weak topics** page
8. **Mock exam** UI and mock analysis
9. **Writing Lab**: task picker, exam editor, feedback view, version history and diff, drills
10. **Revision**: cheat sheets, complexity table, traps compendium, flashcards
11. **Analytics**
12. **Settings**: username / switch user, preferred languages, daily minutes, exam date, completion and weak rule parameters, strict weak mode, extended topics toggle, exam config editor, theme, API key status, export / import
13. **Admin**: review queue, issues, content stats

**Keyboard shortcuts:** `N` next, `T` trace mode, `E` explanation, `?` help. The question player must feel fast: under 200 ms to load the next question locally.

---

## 13. Data model (starting point; refine as needed)

- `users`: id, username (unique, lowercase), created_at, settings (jsonb)
- `syllabus_nodes`: id, track, parent_id, title, weight, tier, prerequisites[], subconcepts[], applicable_types[], applicable_languages[], order
- `lessons`: node_id, mdx_path, sections (jsonb), version
- `question_templates`: id, node_ids[], type, difficulty, languages[], module_path, version
- `questions`: id, node_ids[], subconcept_tags[], type, difficulty, language, stem, code, options (jsonb: text, is_correct, misconception_tag, why_wrong), explanation, watched_vars, line_tags (jsonb), trace (jsonb), source (`template` | `authored`), template_id, seed, params, verified, verified_at, verification_log, status (`active` | `hidden` | `review`)
- `attempts` (append-only): id, user_id, question_id, chosen_option, is_correct, skipped, confidence, time_ms, mode, session_id, created_at, client_id (for offline dedupe)
- `seen_instances`: user_id, question_id, first_seen_at
- `doubts`: id, user_id, question_id, node_id, misconception_tag, user_reason, notes, ai_thread (jsonb), status, resolve_progress (jsonb), created_at, resolved_at
- `topic_progress`: user_id, node_id, state, lesson_progress (jsonb), coverage (jsonb), rolling_accuracy, fsrs (jsonb), due_at, suspect, updated_at
- `cards`: user_id, card_type (`flashcard` | `doubt`), ref_id, fsrs (jsonb), due_at
- `writing_tasks`: id, kind (`essay` | `precis` | `comprehension` | `drill`), content (jsonb), node_ids[]
- `writing_submissions`: id, user_id, task_id, text, word_count, wpm, scores (jsonb), feedback (jsonb), checks (jsonb), version, parent_submission_id, created_at
- `grammar_errors`: user_id, category, original, corrected, submission_id, created_at
- `mocks`: id, user_id, kind, config_snapshot (jsonb), question_ids, answers (jsonb), started_at, submitted_at, score (jsonb), analysis (jsonb)
- `daily_plans`: user_id, date, items (jsonb), completed (jsonb)
- `coding_problems` and `coding_submissions`
- `issue_reports`: question_id, user_id, kind, note, status

---

## 14. PWA and offline

- Precache the app shell. Use runtime caching for lessons and visualizer assets.
- **Download for offline:** per topic or per track, download lessons plus a question pack (pre-verified instances) into IndexedDB.
- Offline attempts, doubts, notes and writing drafts go into a Dexie **sync queue** with `client_id`s. They sync automatically when online, and the server dedupes on `client_id`.
- Show an offline indicator and a pending-sync count.
- AI features and coding mode show "needs internet" when offline.

---

## 15. Milestones and acceptance criteria

### M0: Foundation

**Build:**
- Repo setup
- docker-compose (app, postgres, piston with the 4 runtimes)
- Drizzle schema and migrations
- Username identity (Section 2)
- Base layout with dark/light mode
- PWA manifest and service worker
- `CLAUDE.md`, `README.md`, `.env.example`, `docs/DECISIONS.md`

**Accept when:**
- Entering the same username on two browsers shows the same user
- The session survives a browser restart
- The app is installable on desktop Chrome and Android
- `docker compose up` brings everything up

### M1: Engine plus one complete topic, end to end

**Build:**
- All syllabus nodes loaded (Appendix A)
- Lesson renderer and visualizers needed for the first topics
- Question player, attempts, topic states, completion rule, Gauntlet, doubts, weak detection with re-teaching, FSRS reviews
- Basic dashboard
- Full content for **Stacks** and for **Operators & increment semantics**

**Accept when:**
- Unit tests cover every state transition, the completion rule, the doubt resolution rule and the weak triggers
- I can finish Stacks through the Gauntlet
- Wrong answers appear in Doubts with misconception tags
- Weak triggers fire and re-teaching works

### M2: Verification, generators and traces

**Build:**
- Piston runner
- Nondeterminism and undefined-behaviour checks
- Mutation-based wrong options with misconception tags
- Trace recording (Python harness; instrumentation for C/C++/Java)
- Trace mode UI and first-divergence diagnosis
- `content:verify`, `content:pool`, `content:stats`, `/admin`

**Accept when:**
- 100% of served questions are verified
- The stats report renders
- A deliberately wrong answer key fails verification

### M3: Paper 2 content, all tracks

**Build:**
- Bring every node in Tracks 0–4 to the Content Definition of Done (below), in order of weightage and dependencies
- Commit per topic, and print the `content:stats` delta after each topic

**Accept when:** every core and supporting node meets the definition of done, and the volume targets in Section 9.5 are met.

### M4: Paper 1 Writing Lab

**Build:**
- Track E nodes and lessons
- Exam editor
- Deterministic checks
- AI grading with calibration
- Rewrite loop, grammar error log, drills, the knowledge bank
- Paper 1 content volume targets

### M5: Plans, mocks, analytics and revision

**Build:**
- Year plan and daily plan
- Weekly tests and full mocks in the exact config format
- Coding mode
- Analytics and readiness
- Revision section and AI tutor

### M6: Offline, performance and polish

**Build:**
- Offline packs and sync queue
- Performance pass
- Accessibility pass
- Playwright tests for: username → learn → gauntlet → doubt → resolve; a full mock; a writing task with a rewrite; going offline and syncing
- A final audit of the app against this spec, with gaps listed in `docs/AUDIT.md`

### Content Definition of Done (per leaf node)

- [ ] Lesson with all sections from 6.3, including at least 3 worked examples with traces and a visualizer where relevant
- [ ] At least 40 verified banked questions covering every applicable type × all 4 difficulties, with language variants where applicable
- [ ] At least 2 parametric templates with misconception-tagged mutations
- [ ] `lineTags` on all code; traces recorded
- [ ] At least 10 flashcards, a cheat sheet and a traps list
- [ ] Prerequisites and subconcepts set
- [ ] Coding problems for algorithmic nodes (at least 1–3 per node)

---

## 16. Engineering rules

- TypeScript strict; no `any` without a comment explaining why.
- Engine logic lives in pure functions with unit tests. Generators and verifiers have tests.
- Content in git is the source of truth; the seed script is idempotent.
- Never serve an unverified question.
- Never put copyrighted text in content.
- Validate all content with Zod at seed time, and fail loudly.
- Mobile-first; keyboard-friendly; fast.
- Keep features in clear modules (`engine/`, `content/`, `writing/`, `mocks/`, `analytics/`, `offline/`, `identity/`).
- Later, not now: before any public deployment, add rate limits to the code runner and protect `/admin`. Do not build this now.

---

## Appendix A: Syllabus map

### Track 0: Language Core (tier: supporting; needed for output, trace and debugging questions)

Cover C, C++, Java and Python wherever behaviour differs.

- **0.1 Data types and conversions**: sizes and ranges, overflow, implicit/explicit casting, char ↔ int (ASCII), float precision
- **0.2 Operators**: precedence and associativity, integer division, modulo with negatives, bitwise operators and shifts, logical short-circuit, ternary, compound assignment
- **0.3 Increment and decrement semantics**: pre vs post, use in expressions (defined cases only), in loops and array indexing
- **0.4 Control flow**: if/else chains, switch with fall-through, loops, nested loops, break/continue, loop iteration counting
- **0.5 Functions**: pass by value / reference / pointer, Java reference semantics, Python object model, default arguments (including Python mutable defaults), return values
- **0.6 Scope and lifetime**: local/global, shadowing, static locals, closures (Python)
- **0.7 Recursion fundamentals**: call stack, base cases, recursion trees, counting calls, tail vs non-tail, recursion vs iteration
- **0.8 Pointers, references and memory (C/C++ focus)**: pointer arithmetic, arrays vs pointers, references, dynamic allocation, aliasing; mutability and aliasing in Java/Python
- **0.9 Complexity analysis**: Big-O/Θ/Ω, loop analysis (nested, logarithmic, dependent loops), recurrences, the Master theorem, space complexity
- **0.10 Exceptions and errors**: compile-time vs runtime errors, common runtime errors (index out of bounds, null/None, division by zero), try/catch/finally flow

### Track 1: Data Structures (tier: core; weight 40%)

- **1.1 Arrays**: traversal, insert/delete, searching, prefix sums, two pointers, sliding window, rotation, reversal, frequency counting
- **1.2 Matrices**: 2D arrays, row-major vs column-major address calculation, transpose, rotation, spiral/diagonal traversal, matrix multiplication, sparse matrix representation
- **1.3 Linked lists**: singly/doubly/circular; insert/delete at positions; search; reverse (iterative/recursive); find middle; Floyd cycle detection; merge sorted lists; remove duplicates; pointer-manipulation tracing
- **1.4 Stacks**: array and linked implementations, overflow/underflow; balanced parentheses; infix → postfix/prefix; postfix/prefix evaluation; next greater element; simulating recursion with a stack
- **1.5 Queues**: linear queue, **circular queue (front/rear modulo arithmetic)**, deque, priority queue; queue using stacks and stack using queues; applications
- **1.6 Binary trees**: terminology, properties (max nodes at a level, nodes vs height), full/complete/perfect; traversals (pre/in/post/level order, recursive and iterative); building a tree from traversals; height, size, leaf count, mirror, diameter; basic lowest common ancestor
- **1.7 Binary search trees**: search, insert, **delete (all 3 cases)**, inorder = sorted, min/max, successor/predecessor, validate BST, skewed vs balanced, AVL rotation concepts
- **1.8 Heaps**: array representation and index arithmetic, heapify (sift up/down), insert, extract, build-heap in O(n), min vs max heap, heap sort, priority queue usage, k-th largest
- **1.9 Hashing**: hash functions, collisions, separate chaining, linear/quadratic probing, double hashing, load factor, rehashing; hash maps/sets in each language; applications (frequency, two-sum, duplicates)
- **1.10 Indexing**: array index/address calculation; database/file indexing (primary, secondary, clustered vs non-clustered, dense vs sparse); B-tree and B+ tree structure, search and insertion concepts; how an index speeds up lookups
- **1.11 JSON objects**: structure (objects, arrays, nesting, types); parsing/serializing (Python `json`, Java libraries conceptually, JS-style notation); traversing nested JSON; arrays of objects; filtering/aggregating JSON data; common errors (missing keys, type mismatches)

### Track 2: Algorithms (tier: core; weight 30%)

- **2.1 Searching**: linear; **binary search** (iterative/recursive, first/last occurrence, lower/upper bound, rotated sorted array, binary search on the answer); jump and interpolation search (concepts)
- **2.2 Sorting**: bubble, selection, insertion, merge, quick (Lomuto/Hoare partition, pivot choice), heap, counting, radix, bucket; **array state after k passes**; comparison/swap counts; stability; in-place; best/average/worst complexities
- **2.3 Divide and conquer**: paradigm; merge sort; quick sort; binary search; fast exponentiation; maximum subarray (D&C); counting inversions; recurrence analysis
- **2.4 Greedy**: paradigm and the greedy-choice property; activity selection; fractional knapsack; Huffman coding; job sequencing; coin change (and when greedy fails); minimum platforms
- **2.5 Dynamic programming**: overlapping subproblems and optimal substructure; memoization vs tabulation; Fibonacci; 0/1 knapsack; LCS; LIS; edit distance; coin change (ways and minimum coins); subset sum; rod cutting; matrix-chain multiplication; grid paths; **reading and filling DP tables**
- **2.6 Backtracking**: paradigm; subsets; permutations; combinations/combination sum; N-Queens; rat in a maze; Sudoku; **order of generated outputs**; counting recursive calls; pruning
- **2.7 Pattern searching**: naive search; **KMP (LPS array computation)**; Rabin–Karp (rolling hash, spurious hits); Z-algorithm; Boyer–Moore bad-character concept; complexity comparison

### Track 3: Object-Oriented Programming (tier: core; weight 20%)

- **3.1 Classes and objects**: members, `this`/`self`, object creation, references vs objects, equality (`==` vs `equals`, `is` vs `==`)
- **3.2 Constructors and destructors**: default/parameterized/copy constructors, initialization order, **constructor and destructor call order in inheritance**, Python `__init__`/`__new__` basics
- **3.3 Encapsulation**: access modifiers (Java private/default/protected/public; C++ private/protected/public; Python conventions and name mangling); getters/setters; information hiding
- **3.4 Abstraction**: abstract classes, interfaces, pure virtual functions, Python `abc`; when to use which
- **3.5 Inheritance**: single, multilevel, hierarchical, multiple (C++/Python), the diamond problem, virtual inheritance, Python MRO, `super`
- **3.6 Polymorphism**: compile-time (method and operator overloading, resolution rules), runtime (overriding, virtual functions, dynamic dispatch, vtable concept), upcasting/downcasting, static vs dynamic binding
- **3.7 Static, final and const**: static members and methods, static method hiding vs overriding (Java), `final`/`const`, class vs instance attributes (Python)
- **3.8 Language-specific OOP traps**: C++ object slicing, Java field hiding, shallow vs deep copy of objects, Python mutable class attributes, overloading with type promotion

### Track 4: String Manipulation (tier: core; weight 10%)

- **4.1 Length, indexing and substrings**: per-language semantics (Java `substring(begin, end)`, C++ `substr(pos, len)`, Python slicing including negative steps, C `strlen` vs `sizeof`, null terminator)
- **4.2 Immutability and building strings**: Java/Python immutability, StringBuilder, the Java string pool and `==` vs `equals`, concatenation in loops and its cost
- **4.3 Common operations**: reverse, palindrome, anagram, character frequency, case conversion, split/join, trim, char arithmetic, counting vowels/words, removing duplicates
- **4.4 Regular expressions**: character classes, quantifiers, anchors, groups, alternation, greedy vs lazy; match vs search vs findall; **which strings match this pattern**
- **4.5 String search techniques**: naive, KMP and Rabin–Karp applied to strings (linked to 2.7); substring counting; first/last occurrence

### Track X: Extended (tier: extended; hidden by default)

Graphs (representations, BFS, DFS, topological sort, Dijkstra, MST), tries, segment trees.

### Track E: English (Paper 1; tier: core)

- **E.1 Grammar and usage**: articles, prepositions, tenses, subject–verb agreement, pronouns, modifiers, parallelism, conditionals, active/passive voice, reported speech, punctuation, commonly confused words
- **E.2 Vocabulary**: formal and finance/economy vocabulary, collocations, word in context, phrasal verbs and idioms (appropriate use), avoiding clichés
- **E.3 Sentence craft**: concision, clarity, removing redundancy, sentence variety, active voice preference
- **E.4 Paragraph craft**: topic sentence, PEEL structure, transitions, coherence and cohesion
- **E.5 Essay writing**:
  - Analysing the topic; brainstorming; 5-minute outlines
  - Introduction styles; body arguments with examples and data; counter-arguments; conclusions
  - Essay types (argumentative, discursive, opinion)
  - Word-limit and time management; essay themes (Section 7.6)
- **E.6 Précis writing**:
  - Reading for the main idea; separating key points from examples
  - Compressing to about 1/3; paraphrasing without lifting
  - Keeping the original order and tone; no personal opinions; writing a title; word-count discipline
- **E.7 Reading comprehension**: main idea, specific detail, inference, vocabulary in context, tone and attitude, title selection, summary, answering in your own words within word limits