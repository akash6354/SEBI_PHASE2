# DryRun — rules that persist across sessions

`SPEC.md` is the single source of truth. This file condenses its non-negotiable rules. Also read `AGENTS.md` (Next.js 16 notes: read `node_modules/next/dist/docs/` before using Next APIs; middleware is now `proxy.ts`). Decisions taken on ambiguities live in `docs/DECISIONS.md` — add to it, don't relitigate it.

## How to work
- Build milestone by milestone (SPEC §15). After each: `npm test`, `npm run content:verify`, `npm run content:stats`, short summary of done/next, then continue.
- Ambiguity → choose what best serves one learner preparing for a year who must be able to rely on this app to clear the exam; record it in `docs/DECISIONS.md`.
- Priorities: correctness of content > syllabus coverage > question volume > learning features > polish.
- **No security work**: no auth, rate limits, CSRF, captchas. Exception the user asked for: `/admin` needs the admin username + `ADMIN_PASSWORD` (D-027). (Before any public deploy: rate-limit the runner.)
- Everything is open: prerequisites drive recommendations, never locks.

## Identity
- Username only (3–32 chars, `[a-z0-9_-]`, trimmed, stored lowercase). No password/OTP/email/OAuth — except the admin username, which also needs `ADMIN_PASSWORD` and opens `/admin` (D-027).
- Cookie `dryrun_user` with ~10-year expiry + `localStorage` mirror. Never log out automatically.
- All identity logic in `lib/identity.ts` (pure rules in `lib/identity-rules.ts`). Features call `requireUser()` / `apiUser()`; never read cookies elsewhere.
- All user data is server-side and keyed by `user_id`. Attempts are append-only and dedupe on `client_id`.

## Exam facts
- Never invent exam facts. Pattern lives only in `config/exam.config.json` (overridable from Settings → stored in `app_config`). Read it via `lib/exam-config.ts`. A pattern change is a config edit, never a code change.

## Content & verification (non-negotiable)
- Content files in `content/` are the source of truth; DB is derived by `npm run seed` (idempotent, Zod-validated, fails loudly).
- Every lesson/question/flashcard/passage/drill maps to ≥1 syllabus node in `content/syllabus/*.yaml` and ≥1 subconcept. No orphans.
- **Never serve an unverified question.** Only `verified = true AND status = 'active'` rows are served.
- Code questions: the correct answer is **never hand-written or AI-written** — it comes from running the code in Piston (all language variants, 3 runs, reject nondeterminism). C/C++ compiled with `-Wall -Wextra -fsanitize=undefined,address`; reject UB / unspecified / implementation-defined behaviour. Assume 64-bit Linux, 4-byte int, gcc. Java uses class `Main`.
- Wrong options come from **mutation operators**, each executed; every wrong option carries a `misconceptionTag` and a `whyWrong` note. Options distinct. "Compile error" etc. only when plausible and verified wrong.
- Error-classification options (compile/runtime/infinite loop/runs fine) are correct only when verified by execution. Timeouts = "infinite loop" only when the question is about that.
- Theory questions: two independent blind passes must agree with the key, else review queue.
- Every question: explanation, why-wrong for each wrong option, ≥1 node, ≥1 subconcept, `lineTags` on code, near-duplicate check (pg_trgm).
- All text original. Never copy from coaching sites, books or past papers (style imitation is fine). No copyrighted text.
- Knowledge-bank figures need a source or the card is `needs_review`.

## Content Definition of Done (per leaf)
Lesson with all §6.3 sections (≥3 worked examples with traces, visualizer where relevant) · ≥40 verified banked questions across every applicable type × 4 difficulties with language variants · ≥2 parametric templates with misconception-tagged mutations · lineTags + traces · ≥10 flashcards + cheat sheet + traps · prerequisites + subconcepts · 1–3 coding problems for algorithmic nodes. Fill the biggest gaps in the highest-weightage tracks first (`content:stats` drives this).

## Engineering
- TypeScript strict; no `any` without a comment saying why.
- Engine logic = pure functions with unit tests (`lib/engine/*`). Topic state transitions only in `lib/engine/state.ts`. Generators and verifiers have tests.
- Modules: `lib/engine`, `lib/content`, `lib/writing`, `lib/mocks`, `lib/analytics`, `lib/offline`, `lib/identity.ts`.
- Mobile-first, keyboard-friendly, fast (<200 ms to next question locally). Dark mode default.
- App must be fully usable without an AI key (graceful fallbacks). Providers in `lib/ai.ts`: Groq (`GROQ_API_KEY`, free; `GROQ_MODEL`/`GROQ_MODEL_2`) preferred when set, else Anthropic (`ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`, default `claude-sonnet-5-5`) — D-017. Keys go only in `.env.local`.

## Local dev
- `docker compose up -d postgres piston` · `npm run piston:setup` · `npm run db:migrate` · `npm run seed` · `npm run dev`
- Postgres on `localhost:5435` (user/pass/db `dryrun`), Piston on `localhost:2000`.
