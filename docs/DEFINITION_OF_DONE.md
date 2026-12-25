# DryRun — project Definition of Done

The project is **done** when every box below is ticked. Each item is measurable: `npm run content:stats` (and `/admin/content`), `npx tsx scripts/dev/check-english.ts`, `npm test`, `npm run content:verify`, and the Playwright suite. SPEC.md is the source of each target (section in brackets). `docs/AUDIT.md` must be refreshed at the end.

Work order (CLAUDE.md priorities: correctness > coverage > volume > features > polish): finish Paper 1 volume → Paper 1 model essays → Track E leaves → Paper 2 leaves (highest weightage first: ds 40%, algo 30%, oop 20%, str 10%, then lang) → open feature gaps in AUDIT → final audit.

## A. Paper 1 volume targets (§9.5)

| Target | Goal | Status (2026-12-24) |
|---|---|---|
| Essay topics with outline hints | 300 | ✅ 300 |
| Model essays (`modelEssay` on essay tasks) | 30 | ✅ 30 (counted by `content:stats`) |
| Original précis passages (model précis, key points, title) | 200 | ✅ 200 |
| Original comprehension passages (4–6 questions, model answers, marks) | 200 | ✅ 200 |
| Grammar & vocabulary drill items | 1,500 | ✅ 1,520 (every Track E leaf ≥ 41) |
| Knowledge cards (figures sourced) | 150 | ✅ 150, 0 needs review |
| Calibration answers per task type (essay / précis / comprehension) | 10 each | ✅ 10 / 10 / 10 |

## B. Paper 2 volume targets (§9.5)

| Target | Goal | Status |
|---|---|---|
| Leaf nodes | ≥150 | ✅ 183 |
| Verified banked questions | ≥6,000 | ✅ 6,014 |
| Parametric templates | ≥300 | ✅ 367 |
| Verified pool instances | ≥20,000 | ✅ 54,452+ |
| Coding problems (≥10 hidden tests) | ≥150 | ✅ 150 |
| Flashcards | ≥10 per leaf | ✅ 2,320 |

## C. Content Definition of Done per leaf (§15) — every core and supporting leaf

A leaf counts only when `content:stats` prints `✓ done` for it:
- lesson with all §6.3 sections, ≥3 worked examples with traces, visualizer where relevant
- ≥40 verified banked questions across every applicable type × 4 difficulties, language variants (cpp/java/python, D-023)
- ≥2 parametric templates with misconception-tagged mutations
- lineTags on code, traces recorded
- ≥10 flashcards, cheat sheet, traps
- prerequisites and subconcepts
- 1–3 coding problems for algorithmic nodes

| Track | Leaves | Done (2026-12-25 latest, 2026-12-24 start) | Leaves with banked < 40 | Leaves with empty cells |
|---|---|---|---|---|
| ds | 65 | 65 (19) | 0 | 0 |
| algo | 45 | 45 (21) | 0 | 0 |
| oop | 25 | 25 (7) | 0 | 0 |
| str | 15 | 15 (4) | 0 | 0 |
| lang | 33 | 33 (9) | 0 | 0 |
| eng (Track E) | 37 | 37 (37) | 0 | 0 |
| **Total** | **220** | **220 (97)** — Paper 2: 183 / 183 | | |

These counts are taken from `content:stats` (per-leaf status lines), not tallied by hand; a leaf can appear in both of the last two columns. Leaves flagged only for "languages behind" are counted as not done.

**Closed on 2026-12-25: all 183 Paper 2 leaves and all 37 Track E leaves print `✓ done` in `content:stats`** (73 801 verified, servable question rows; 150 coding problems; 522 unit tests).

Closed on 2026-12-24: every lesson has ≥3 worked examples (113 executed examples added to 68 Paper 2 lessons; prose examples for Track E, D-029), every core leaf has ≥2 templates (65 added, D-031–D-033), every Track E leaf has ≥40 banked questions with every type × difficulty cell filled (about 1,200 added; the last two re-verify after a near-duplicate fix).

What is left for Paper 2 is authored banked questions: leaves under 40 verified groups, and empty type × difficulty cells (a template's type also fills its cell). `content:stats` "Fill next" orders them by gap × weightage. (Until 2026-12-24 the stats line "leaves meeting the Definition of Done" also counted Track E leaves against the Paper 2 total; it now counts Paper 2 only and Track E has its own line.)

## D. Features and quality (§15 milestones, open items from AUDIT.md)

- [x] Visualizers listed in §6.3 that are still missing (refresh the list from AUDIT.md) — 2026-12-25: all 13 built (D-038), embedded in 35 more lessons; frames computed by tested builders or recorded from real runs
- [x] Trace mode for C++/Java variants (§6.9), or a recorded decision explaining why line tags suffice — 2026-12-25: D-039; C++/Java variants trace the recorded run of their Python variant (~73 %), the rest show line concepts
- [x] Track E practice drives English topic states (§7.1, D-016) — 2026-12-25: D-040; drills + scored tasks drive complete / weak / recovery / review; verified end to end on a production build
- [x] Coding mock locks at time-up (§8) — 2026-12-25: D-041; enforced on the server (late submissions judged but not counted), verified end to end
- [x] All 13 question types reachable; no unverified question served (spot-check query) — 2026-12-25: D-042; `scripts/check-serving.mts` (12 MCQ types servable and served live, 150 coding problems, 0 attempts on non-servable rows) + serving-guard test
- [x] `npm test` green, `npm run build` green, Playwright flows green — 2026-12-25: 565 unit tests; production build OK; 5/5 Playwright flows after updating three tests to the current UI (greeting, "Practise this topic", exam-hall mock start, doubt progress text)
- [ ] `docs/AUDIT.md` rewritten against the current app, with no ❌ left unexplained

## E. How each step closes

After each batch: validate (`check-english.ts` or `content:verify`), confirm theory rows, `npm run seed` prints ✓, commit, push, update the status columns above.
