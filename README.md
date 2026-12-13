# DryRun

A personal web app (installable PWA) for preparing the **SEBI Grade A — IT stream, Phase 2** exam: Paper 1 (English descriptive) and Paper 2 (IT: data structures, algorithms, OOP, strings). Teach → ask every kind of question → mark complete → doubts → weak-topic re-teaching → spaced review. See [`SPEC.md`](SPEC.md) for the full specification and [`docs/DECISIONS.md`](docs/DECISIONS.md) for decisions taken along the way.

## Quick start (everything in Docker)

```bash
cp .env.example .env.local    # optional: add GROQ_API_KEY (free) or ANTHROPIC_API_KEY for AI grading / tutor
docker compose up -d --build  # builds the app image (~2 GB RAM for the build), migrates, seeds, serves
npm run piston:setup          # one-off: installs C/C++ (gcc), Java and Python 3 into Piston (several minutes)
```

The app container reads AI keys from `.env` or `.env.local`; the database and runner addresses are fixed inside the compose network. Rebuild after pulling changes: `docker compose up -d --build app`.

Open http://localhost:3000, type a username, and start. The same username on any device loads the same progress.

## Local development

Requirements: Node 24+, Docker.

```bash
npm install
docker compose up -d postgres piston
npm run piston:setup          # first time only
cp .env.example .env.local
npm run db:migrate
npm run seed                  # loads /content into the database (idempotent)
npm run dev                   # http://localhost:3000
```

| Command | What it does |
| --- | --- |
| `npm test` | Vitest unit tests (engine, generators, verifiers) |
| `npm run test:e2e` | Playwright flows |
| `npm run seed` | Validate all content with Zod and load it into Postgres |
| `npm run content:verify` | Run every question (and coding problem) through the verification pipeline (Piston); `-- --fill-coding` fills hidden-test outputs from reference solutions |
| `npm run content:blind` | Blind passes for theory questions (`--export` / `--import`); Groq passes are advisory only (D-018) |
| `npm run content:review` | `--list [--brief] [--node x]` theory questions awaiting review; `--confirm id1,id2` records reviewed passes |
| `npm run content:pool` | Generate and verify template instances into the offline pool |
| `npm run content:stats` | Coverage report vs targets (also at `/admin/content`) |
| `npm run grader:calibrate` | Compare AI grader scores with calibration targets (needs an AI key) |
| `npm run piston:setup` | Install the 4 language runtimes into Piston |

## Project status

All feature areas are built; content is still small (one complete leaf). See [`docs/AUDIT.md`](docs/AUDIT.md) and `npm run content:stats`.

## AI key (optional, free option)

Get a free key at https://console.groq.com/keys and put it in `.env.local` as `GROQ_API_KEY=gsk_...`. It powers writing grading, explain-back grading, the AI tutor and theory blind passes (`openai/gpt-oss-120b`, with `qwen/qwen3.8-27b` as the second blind solver; change with `GROQ_MODEL` / `GROQ_MODEL_2`). An `ANTHROPIC_API_KEY` works too; Groq wins if both are set. Never put a key in `.env.example` (it is committed).

## Without an AI key

Everything works. AI grading falls back to a rubric checklist, model answer, key points and deterministic checks; explain-back falls back to self-checking against key points; the AI tutor shows as unavailable.

## Install as an app

Chrome/Edge desktop: the install icon in the address bar. Android: browser menu → *Install app*. iOS Safari: Share → *Add to Home Screen*. (The service worker is active in production builds: `npm run build && npm start`.)

## Deploying on a VPS

The same `docker compose up -d --build` works on a single VPS. Put a reverse proxy with TLS in front of port 3000. Before making it public: add rate limits to the code runner and protect `/admin` (deliberately not built yet).
