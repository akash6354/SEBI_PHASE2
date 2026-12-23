# Decisions

Choices made where `SPEC.md` was ambiguous or silent. Each picks what best serves one learner preparing for a year.

### D-001 Next.js 16 / Tailwind 4 / shadcn (base-ui flavour)
Latest stable at build time: Next 16.5, React 19.3, Tailwind 4.3, shadcn 4 (`base-nova` style, built on `@base-ui/react`). Next 16 renames middleware to `proxy.ts`; we don't need it.

### D-002 Ports
Postgres container on host port **5435** and Piston on **2000**, because 5432–5434 were already in use on the dev machine. Configurable via `POSTGRES_HOST_PORT` / `PISTON_HOST_PORT`.

### D-003 Piston runtimes
Piston's package index offers gcc 10.2.0 (provides both `c` and `c++`), Java 15.0.2 and Python 3.12.0. These are installed by `scripts/setup-piston`. Questions state "gcc 10, 64-bit Linux, 4-byte int" in metadata.

### D-004 Cache Components off; Serwist for offline
Every page is per-user and dynamic, so `cacheComponents` is disabled. Offline comes from the Serwist service worker (`@serwist/turbopack`, works with Turbopack) plus Dexie for question packs and the sync queue. The SW is disabled in `next dev` to avoid stale caches; test offline with `npm run build && npm start`.

### D-005 Session restore from localStorage
If the cookie disappears (e.g. iOS clearing cookies for an installed PWA) but `localStorage` still holds the username, the username screen silently restores the session. "Switch user" clears both, so it never loops. This honours "never log out automatically".

### D-006 Exam config storage
`config/exam.config.json` holds the defaults (in git). Edits made in Settings/Admin are stored in the `app_config` table and override the file; "Reset to file defaults" removes the override. Everything reads through `lib/exam-config.ts`. The config is global, not per-user (it describes the exam, not the learner).

### D-007 Language-variant identity and the coverage rule
A concept question with C/C++/Java/Python variants is stored as one row per language sharing a `group_id`. "Every cell has at least 2 correct answers in at least one preferred language" is implemented as: **at least 2 correct answers to distinct question groups, each answered in one of the learner's preferred languages** (language-neutral questions always qualify). Answering the same question in two languages counts once. A different language rendering of the same group is **not** a fresh variant for doubt resolution or misconception re-checks.

### D-008 Coverage cells without content
A (type × difficulty) cell counts toward the completion rule only when at least one verified question exists for it in the learner's preferred languages (language-neutral questions count for every language). Otherwise a topic could never complete while its content is still being written. Likewise a cell with only one available question group requires that one (min(2, groups available)); the Content Definition of Done and the template pools make ≥2 the normal case. The coverage grid still shows empty cells, and `content:stats` flags them as gaps.

### D-009 Strict C/C++ compilation inside Piston
Piston's gcc package compiles with fixed flags (`gcc -std=c11 *.c`). Because we self-host Piston, `scripts/setup-piston` patches two package scripts: `compile` reads extra flags from a submitted file named `dryrun_flags` (we send `-Wall -Wextra -fsanitize=undefined,address -fno-sanitize-recover=all`), and `run` launches the binary under `setarch -R` (ASLR off) because AddressSanitizer aborts on kernels with `vm.mmap_rnd_bits=32` (Docker Desktop/WSL2). Any compiler warning rejects a question unless the question lists that warning in `allowWarnings` (it is the point of the question). Verified on gcc 10.2: signed overflow, heap/stack out-of-bounds are caught by the sanitizers; uninitialised reads by `-Wuninitialized`.

### D-010 Java and Python compile errors
Piston runs Java 15 in single-file source mode and Python directly, so compile/syntax errors surface at run time. The runner classifies `Main.java:N: error:` and `SyntaxError`/`IndentationError` as compile errors.

### D-011 Verification ledger
`npm run content:verify` writes results to `content/verification/ledger.json` (committed), keyed by question row id with the content hash. The seed marks a question verified only when the ledger entry exists, passed, and the hash still matches; editing a question un-verifies it until it is verified again. This keeps the DB fully derivable from git without needing Piston at seed time. Theory blind passes live in `content/verification/blind-passes.json`.

### D-012 Learner timezone
Doubt resolution needs "2 different days". Days are computed in the learner's timezone, default `Asia/Kolkata` (the exam is in India), editable in Settings.
### D-013 Weak detection after recovery
Weak triggers (rolling accuracy, repeated misconceptions) only count attempts and doubts since the topic last changed state. Otherwise a topic that just passed its mini-gauntlet (15 answers) would be re-flagged at once by the older misses still inside the 20-attempt window, or by doubts that cannot resolve until a second day. A failed spaced review still makes it weak immediately.

### D-014 AI calls: no temperature parameter; refusal fallback on
The spec asks for "temperature 0" grading. As of the 2026-10-21 API version the Messages API rejects `temperature`, so grading consistency comes from a fixed rubric (content file), a fixed system prompt, a Zod-validated structured output, and calibration against reference answers (`npm run grader:calibrate`). The model is `ANTHROPIC_MODEL` (default `claude-sonnet-5-5`, as the spec says). Requests enable the server-side refusal fallback (`fallbacks: "default"`), so a safety-classifier decline is retried on a fallback model inside the same call; remove `FALLBACK` in `lib/ai.ts` to turn it off.

### D-015 Piston limits for coding mode
Piston's API rejects request bodies of roughly 450 KB and above, so coding tests are kept under ~100 KB of input each; problem constraints are stated at sizes the judge can actually test (no promises of a time-limit failure that the test data cannot trigger). The run output cap is raised to 4 MB (`PISTON_OUTPUT_MAX_SIZE`) and Java gets a fixed start-up allowance on top of each problem's time limit. Expected outputs of hidden tests come from the reference solution (`content:verify --fill-coding`) and are re-checked on every verify.

### D-016 Paper 1 drills are self-checking writing tasks
Drills (sentence correction, fill-in, concision, paraphrase…) live in the Writing Lab and check instantly against the authored answer, or with deterministic checks plus a model answer for open drills. They are not served as "verified questions" in the Paper 2 player, so they do not need execution or blind-pass verification. English topic states (Track E) are driven by writing practice links in the plan rather than the MCQ completion rule; this is listed as a gap in docs/AUDIT.md.

### D-017 Groq as a free AI provider
The learner has no paid API budget, so `lib/ai.ts` also supports Groq's free tier (OpenAI-compatible API, plain `fetch`, no extra dependency). If `GROQ_API_KEY` is set it is used; otherwise `ANTHROPIC_API_KEY`; `AI_PROVIDER=groq|anthropic` forces one. Defaults: `GROQ_MODEL=openai/gpt-oss-120b` (strict JSON-schema output, reasoning effort) and `GROQ_MODEL_2=qwen/qwen3.8-27b` (JSON mode, schema in the prompt). Theory blind passes use the two models for passes a and b, so the "two independent passes" come from two different model families as well as different prompts and option orders. Every structured reply is still Zod-validated and grader scores are clamped to the rubric. Free-tier rate limits (HTTP 429) are waited out using `retry-after`. The app still works with no key at all.

### D-018 Correctness ownership: execution and review, Groq only advisory
The learner judged the free Groq models too weak to act as verifiers. Groq (and any solver listed in `content/verification/solver-policy.json`) is now advisory only: its blind passes are kept and shown, a disagreement with a key is flagged by `content:verify` for re-checking, but agreement never verifies a question. Correctness is established by (1) execution wherever the answer is computable — code questions as before, plus a new `reference` verification kind for language-neutral questions (a Python program whose output must equal the key and no distractor), or (2) a recorded review pass (`npm run content:review -- --confirm <ids>`, solver `claude-review`) after the question, key and every distractor have been checked, or (3) two independent accepted solvers. Recording review passes in bulk is an oversight decision for the learner to approve.

### D-019 Even coverage across C, C++, Java and Python
The learner asked that no language be left behind (C++ had a fraction of the Python and Java questions). Rule: a code question on a language-neutral idea (algorithms, data structures, most string and control-flow topics) carries all four variants — c, cpp, java, python — each executed and verified to give the same answer. Language-specific topics (Python MRO, the Java string pool, C strings, C++-only features) stay in their own language(s). Templates generate all four languages. `content:stats` prints code questions per language (authored + pool) and flags any topic whose code questions use two or more languages but where one language has less than half the questions of the best-covered one ("languages behind"). C++ variants are idiomatic (std::vector, std::string, iostream, smart pointers), not C with a different header, and dynamic memory is owned (no leaks under AddressSanitizer).

### D-020 Paper 1 follows reported past papers; past essay prompts used verbatim
The user asked for Paper 1 practice modelled on what SEBI actually sets, and allowed copying past questions for personal use. No official SEBI papers are public; the only sources are coaching-site recollections (c4scourses, bankwhizz, edutap — wording varies between them).
- **Past essay prompts** (2020, 2022, 2024, 2025) are stored verbatim as reported, in `content/english/essays/pyq.json`, with the year in `theme` ("Past paper 2024 · Management"). They are short prompts, i.e. facts about what was asked. Outline hints are original.
- **Précis and comprehension passages stay original.** Recollected passages are the coaching institutes' own copyrighted writing and the repo is pushed to GitHub, so they are not reproduced. New passages are written on the reported subjects and at the reported lengths instead.
- **Pattern used for new content:** essay = 1 of 4 topics in a recurring mix (management · finance/economy · contemporary social issue · technology's impact), about 250–400 words. Précis passage about 360–450 words on business/economy/global affairs (2025: trade and tariffs), target about 120–150 words. Comprehension on technology/sustainability/economy themes (2025: water use by data centres), with a mix of factual, inference and vocabulary questions.

### D-021 Coding-problem test inputs stay under ~95 KB
The local Piston API rejects request bodies above roughly 100 KB (HTTP 400), so hidden tests are capped at 95 KB of input each (the generator asserts this). Large tests still go well beyond what an O(n²) solution can finish within the time limit (e.g. n ≈ 4,000–6,000 with 10^9-sized values, or 2,000 × 2,000 for LCS), so efficiency is still tested; the stated constraints describe the intended problem and may exceed the largest stored test. Expected outputs are never hand-written: `content:verify --fill-coding` runs the reference in Piston, and sample outputs are checked against it.

### D-022 Mocks run in a separate exam hall; theme lives in a cookie
- **Exam hall.** Every timed mock (Paper 1, Paper 2, weekly, coding) runs under `app/(exam)`, which has no app header or tab bar, so the screen matches a real computer-based test: instructions and declaration, then a light exam console with a timer, palette or problem tabs, and a submit confirmation. Time running out submits automatically. Results open only after submission; opening a running mock's result URL leads back into the hall. Full screen is requested but not enforced (no security work).
- **Theme.** The light/dark choice is stored in the `dryrun_theme` cookie (10-year expiry, mirrored to localStorage) and the root layout reads it to render `<html class="dark">`. This replaces an inline script, which React 19 flags as an error in development. Reading this UI cookie in the root layout does not touch identity, which stays in `lib/identity.ts`.
- **Lesson check.** `npm test` (and `npm run content:lessons`) compiles and renders every lesson with stand-in components, because braces or angle brackets in prose either fail to compile or compile into a variable lookup that throws only when rendered.

### D-023 No new C questions
On 2026-12-22 the user said not to write C questions any more. New code questions and templates get `cpp`, `java` and `python` variants only; this replaces the four-language rule in D-019. Existing verified C questions stay in the bank and are still served. `content:stats` balances languages across C++, Java and Python only (`AUTHORED_LANGS`) and keeps counting C rows in the totals.

### D-024 Template pools are moderate; template rules are tested, not seeded
- **Pool size.** On 2026-12-23 the user asked that templates not produce too many questions each. New templates use about 48 seeds (`MEDIUM_SEEDS` in `lib/templates/kit.ts`), giving roughly 15–50 distinct instances per template (×1–3 languages). A template whose filter rejects many seeds raises `seeds` until it reaches that range, with a comment saying why. Older templates (60–320 seeds) keep their verified pools.
- **Three distinct wrong outputs.** Many generators simulate their mutants in TypeScript and drop instances where fewer than three mistakes give different outputs, so Piston time is not spent on instances that would be rejected. The answer and the options still come only from Piston runs.
- **Modelled distractors.** Where a misreading cannot be written as a small code change (for example "the base constructor is assumed not to run"), the wrong option is a program that prints the predicted output, as `tpl-alias-copy` already did. The correct answer is always executed code.
- **Checks.** Seeding validates authored questions but not template pool rows, so `tests/unit/templates.test.ts` checks every template: leaf nodes, applicable type and languages, known subconcepts and line tags, known misconception tags, unique tags within an instance (the served whyWrong is looked up by tag), and deterministic generation. Templates written before the unique-tag rule are listed in `LEGACY_DUP_TAGS` and should be fixed when they next change.
- **C++ warnings.** A mutant that stops using a variable triggers `-Wunused-variable`, so such mutants either mark the variable used (`(void)x;`) or declare it only where needed; formula programs mark variables `[[maybe_unused]]`. gcc's `-Wdangling-else` rules out a C++ variant of the dangling-else template.
