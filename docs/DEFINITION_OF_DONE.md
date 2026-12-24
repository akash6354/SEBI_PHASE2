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
| Parametric templates | ≥300 | ✅ 301 |
| Verified pool instances | ≥20,000 | ✅ 51,799 |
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

| Track | Leaves | Done |
|---|---|---|
| ds | 65 | 10 |
| algo | 45 | 13 |
| oop | 25 | 6 |
| str | 15 | 4 |
| lang | 33 | 4 |
| eng (Track E) | 37 | 0 |
| **Total** | **220** | **37** |

Most common gaps: empty type×difficulty cells (139 leaves), banked < 40 (127), worked examples < 3 (98), templates < 2 (65).

## D. Features and quality (§15 milestones, open items from AUDIT.md)

- [ ] Visualizers listed in §6.3 that are still missing (refresh the list from AUDIT.md)
- [ ] Trace mode for C++/Java variants (§6.9), or a recorded decision explaining why line tags suffice
- [ ] Track E practice drives English topic states (§7.1, D-016)
- [ ] Coding mock locks at time-up (§8)
- [ ] All 13 question types reachable; no unverified question served (spot-check query)
- [ ] `npm test` green, `npm run build` green, Playwright flows green
- [ ] `docs/AUDIT.md` rewritten against the current app, with no ❌ left unexplained

## E. How each step closes

After each batch: validate (`check-english.ts` or `content:verify`), confirm theory rows, `npm run seed` prints ✓, commit, push, update the status columns above.
