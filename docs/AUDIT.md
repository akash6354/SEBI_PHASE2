# Audit against SPEC.md

Status as of 2026-12-13. ✅ built and exercised · 🟡 built, partial or not exercised end to end · ❌ not built.
"Exercised" means run against the real database and Piston (unit tests, scripted API flows, curl smoke tests, or the Playwright suite). `npm run build` succeeds and all 5 Playwright flows in `tests/e2e/` pass against the production build (identity across browsers, learn → gauntlet → doubt, Paper 2 mock, writing rewrite + diff, offline queue + sync).

## The honest headline

The **engine and every feature area exist**; the **content is at roughly 1–7 % of the volume targets**. All seven Stacks leaves have a full lesson (3 execution-verified worked examples each), 9–48 banked questions and ≥10 flashcards; five have parametric templates (6 templates, 2,688 verified pool instances). No other topic has content yet. The spec expects content to be written "topic by topic, across sessions"; `npm run content:stats` and `/admin/content` list exactly what is missing, in priority order.

## By section

| § | Requirement | Status | Notes |
|---|---|---|---|
| 0 | CLAUDE.md, DECISIONS.md, milestone checks | ✅ | 16 decisions recorded |
| 1 | Core loop teach → ask → complete → doubts → weak → review | ✅ | Proven by `scripts/dev/e2e-gauntlet.mts` and `e2e-weak-loop.mts` against the API |
| 2 | Username identity, 10-year cookie + localStorage, switch user, export/import | ✅ | Same user across browsers verified with curl; import dedupes |
| 3 | Editable exam config (file + Settings/Admin editor) | ✅ | All mocks/plan/analytics read it |
| 4 | PWA: manifest, maskable icons, SW, installable | 🟡 | Manifest/icons/SW served; install prompt not tested on Android/desktop |
| 5 | Stack (Next 16, Drizzle, Piston 4 runtimes, Shiki, CodeMirror, ts-fsrs, Serwist, Dexie, Anthropic, Recharts, Vitest, Playwright, compose) | ✅ | Full `docker compose up -d --build` verified: app image builds (fonts self-hosted, no network needed), migrates, seeds, serves; all 5 Playwright flows pass against the container; C (with sanitizers), Java, Python and Groq reachable from it |
| 6.1 | Syllabus map, strict, all nodes | ✅ | 228 leaves (183 Paper 2, 37 English, 8 extended), 64 misconception tags |
| 6.2 | Topic states, pure module, tested | ✅ | `lib/engine/state.ts`, every (state × event) pair tested |
| 6.3 | Lesson structure + visualizers | 🟡 | Worked-example outputs are verified by execution in `content:verify`. Lesson renderer, worked-example stepper and StackViz done. ArrayViz, MatrixViz, LinkedListViz, QueueViz, TreeViz, HeapViz, HashTableViz, RecursionTreeViz, DPTableViz, StringPointerViz, CallStackViz, VariableTableViz **not built yet** (the shared frame player exists) |
| 6.4 | 13 question types, language variants | ✅ | All verification kinds implemented; coding problems in coding mode |
| 6.5 | Coverage matrix, Gauntlet, completion rule | ✅ | Re-queues fresh variants per missed misconception |
| 6.6 | Doubts + 2-fresh-variants-on-2-days resolution | ✅ | Timezone-aware days |
| 6.7 | Weak triggers, strict mode, focused re-teach, mini-gauntlet, prerequisite back-propagation | ✅ | |
| 6.8 | FSRS topic reviews and cards | ✅ | |
| 6.9 | Trace mode, first divergence, lineTags | 🟡 | Works for Python (settrace harness in Piston). C/C++/Java instrumented traces not built; those variants show line concept tags only |
| 6.10 | Confidence tags + negative-marking analytics | ✅ | |
| 6.11 | Explain-back | ✅ | AI with key, self-check without |
| 7 | Writing Lab: editor, checks, AI grading, rewrite + diff, error log, drills, knowledge bank, calibration | ✅ | AI grading + calibration run via Groq (2 calibration answers: MAE 3 marks, grader slightly harsh; need ≥10 per task) |
| 7.1 | English skills use topic states/doubts/weak | ❌ | Drills and writing do not yet drive Track E topic states (D-016) |
| 8 | Practice modes 1–10 | 🟡 | All present; coding mock has no auto-lock at time-up (shows "time is up") |
| 9.2 | Parametric generators, mutation operators, Piston-derived answers | 🟡 | Framework + pool done; **6 templates** (target 300). Mutation operators are implemented per template, not yet as a shared library covering all 18 listed operators |
| 9.3 | Verification pipeline | ✅ | Execution ×3, sanitizers (ASan+UBSan verified), warnings, nondeterminism, pg_trgm near-duplicates, theory blind passes (run via Groq: gpt-oss-120b + qwen3.8-27b; all 513 rows servable) |
| 9.4 | Banked questions; LLM drafting via Message Batches | 🟡 | 47 authored for one leaf; `content:generate:llm` not built |
| 9.5 | Volume targets | ❌ | See `npm run content:stats` |
| 9.6 | content:stats + /admin/content | ✅ | |
| 9.7 | Report issue, review queue | ✅ | |
| 10 | Year plan, daily plan, streak, heatmap, countdown | ✅ | |
| 11 | Readiness, projection, analytics | ✅ | |
| 12 | Screens 1–13, keyboard shortcuts | ✅ | Next question median 33–77 ms locally (scripted run) |
| 13 | Data model | ✅ | Plus `practice_sessions`, `app_config`, `flashcards` |
| 14 | Offline: precache, packs, Dexie sync queue, indicator | ✅ | Offline pack → answer offline → sync on reconnect passes in Playwright |
| 15 | Milestones | 🟡 | M0–M2, M4–M6 features built; M3 content far from done |
| 16 | Engineering rules | ✅ | Strict TS, no `any`, pure engine with tests (115 unit tests) |

## Next steps, in order

1. Install as an app on Android/desktop by hand (not testable in Playwright).
2. Add more calibration answers (≥10 per task type) and re-run `npm run grader:calibrate` to check the Groq grader.
3. Content, by `content:stats` priority: finish the other six Stacks leaves and the Operators / increment leaves (M1 scope), then DS → Algorithms → OOP → Strings; two templates per leaf first, since each yields ~100+ verified instances.
4. The remaining visualizers, C/C++/Java instrumented traces, a shared mutation-operator library, `content:generate:llm`, and Track E topic states.
