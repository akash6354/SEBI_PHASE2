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

### D-007 Language-variant identity
A concept question with C/C++/Java/Python variants is stored as one row per language sharing a `group_id`. Coverage counts a cell when ≥2 correct answers exist in at least one preferred language; "fresh variant" means a different `group_id` (a different language rendering of the same group is **not** fresh for doubt resolution).
