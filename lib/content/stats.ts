/** Content coverage report vs the volume targets of SPEC §9.5 (used by content:stats and /admin/content). */
import fs from "node:fs";
import path from "node:path";
import { CONTENT_DIR, type Syllabus } from "./syllabus";
import { loadLessons } from "./lessons";
import { loadAuthoredQuestions } from "./questions";
import { loadTemplates, readPool } from "@/lib/templates/pool";
import { readLedger, isVerified } from "@/lib/verify/ledger";
import { DIFFICULTIES, MCQ_TYPES } from "./schemas";
import { loadCodingFiles } from "./coding";

/** Languages that code questions are counted in (existing C rows still count towards the totals). */
export const CODE_LANGS = ["c", "cpp", "java", "python"] as const;
/** Languages new questions are written in and balanced across: no new C questions (D-023, replaces D-019's four). */
export const AUTHORED_LANGS = ["cpp", "java", "python"] as const;

export const TARGETS = {
  paper2Leaves: 150,
  bankedPerLeaf: 40,
  templatesPerLeaf: 2,
  instancesPerTemplate: 50,
  pool: 20000,
  codingProblems: 150,
  hiddenTestsPerProblem: 10,
  flashcardsPerLeaf: 10,
  essayTopics: 300,
  modelEssays: 30,
  precis: 200,
  comprehension: 200,
  drills: 1500,
  knowledgeCards: 150,
  calibrationPerTask: 10,
};

export type NodeStats = {
  id: string;
  title: string;
  track: string;
  tier: string;
  weight: number;
  lesson: boolean;
  lessonMissing: string[];
  workedExamples: number;
  banked: number; // verified authored groups
  bankedRows: number;
  pendingTheory: number;
  cells: { type: string; difficulty: string; groups: number }[];
  emptyCells: number;
  languages: Record<string, number>;
  /** Verified code questions per language: authored rows + template pool instances. */
  codeLangs: Record<string, number>;
  /** Languages below half of the best-covered one (language-neutral nodes only). */
  langsBehind: string[];
  templates: number;
  poolInstances: number;
  flashcards: number;
  cheatSheet: boolean;
  traps: boolean;
  gaps: string[];
  score: number; // 0..1 completeness against the Definition of Done
};

function countFlashcards(): Map<string, number> {
  const m = new Map<string, number>();
  const dir = path.join(CONTENT_DIR, "flashcards");
  if (!fs.existsSync(dir)) return m;
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json"))) {
    try {
      const j = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as { nodeId: string; cards: unknown[] };
      m.set(j.nodeId, (m.get(j.nodeId) ?? 0) + j.cards.length);
    } catch { /* reported by seed */ }
  }
  return m;
}

/** Essay tasks that carry a model essay (SPEC §9.5: 30 model essays). */
function countModelEssays(): number {
  const dir = path.join(CONTENT_DIR, "english/essays");
  if (!fs.existsSync(dir)) return 0;
  let n = 0;
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json"))) {
    try {
      const j: unknown = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
      if (Array.isArray(j)) n += j.filter((t) => typeof (t as { modelEssay?: unknown }).modelEssay === "string").length;
    } catch { /* reported by seed */ }
  }
  return n;
}

function countJsonItems(rel: string): number {
  const dir = path.join(CONTENT_DIR, rel);
  if (!fs.existsSync(dir)) return 0;
  let n = 0;
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json"))) {
    try {
      const j = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
      n += Array.isArray(j) ? j.length : Array.isArray(j.items) ? j.items.length : 1;
    } catch { /* reported by seed */ }
  }
  return n;
}

export async function contentStats(syl: Syllabus) {
  const { lessons } = loadLessons();
  const lessonBy = new Map(lessons.map((l) => [l.nodeId, l]));
  const { rows } = loadAuthoredQuestions();
  const ledger = readLedger();
  const { templates } = await loadTemplates();
  const flash = countFlashcards();
  const leaves = syl.leaves.filter((n) => n.tier !== "extended");

  const nodes: NodeStats[] = leaves.map((n) => {
    const mine = rows.filter((r) => r.nodeIds.includes(n.id));
    const ok = mine.filter((r) => isVerified(ledger, r.id, r.contentHash));
    const okGroups = new Set(ok.map((r) => r.groupId));
    const pending = new Set(mine.filter((r) => r.input.verify.kind === "theory" && !isVerified(ledger, r.id, r.contentHash)).map((r) => r.groupId)).size;
    const tpls = templates.filter((t) => t.template.nodeIds.includes(n.id));
    const codeLangs: Record<string, number> = Object.fromEntries(CODE_LANGS.map((l) => [l, 0]));
    const pool = tpls.reduce((s, t) => {
      const p = readPool(t.template.id);
      if (!(p && p.version === t.template.version && p.sourceHash === t.sourceHash)) return s;
      for (const rec of p.records) codeLangs[rec.lang] = (codeLangs[rec.lang] ?? 0) + 1;
      return s + p.records.length;
    }, 0);
    const tplCells = new Set(tpls.map((t) => t.template.type));
    const types = n.applicableQuestionTypes.filter((t) => MCQ_TYPES.includes(t));
    const cells = types.flatMap((t) => DIFFICULTIES.map((d) => ({
      type: t as string, difficulty: d as string,
      groups: new Set(ok.filter((r) => r.type === t && r.difficulty === d).map((r) => r.groupId)).size,
    })));
    const emptyCells = cells.filter((c) => c.groups === 0 && !tplCells.has(c.type as never)).length;
    const languages: Record<string, number> = {};
    for (const r of ok) languages[r.language ?? "any"] = (languages[r.language ?? "any"] ?? 0) + 1;
    for (const r of ok) if (r.language) codeLangs[r.language] = (codeLangs[r.language] ?? 0) + 1;
    // Language balance (D-019, D-023): a node whose code questions use two or more languages is language-neutral, so
    // every language should reach at least half of the best-covered one. Single-language nodes are exempt.
    // Only the languages the syllabus marks as applicable to this topic (e.g. no C for OOP) are expected.
    // A language-specific topic names the languages it is about (balanceLanguages, D-037); only those are balanced.
    const expected = n.balanceLanguages.length
      ? AUTHORED_LANGS.filter((l) => n.balanceLanguages.includes(l))
      : AUTHORED_LANGS.filter((l) => !n.applicableLanguages.length || n.applicableLanguages.includes(l));
    const used = expected.filter((l) => codeLangs[l] > 0);
    const most = Math.max(0, ...expected.map((l) => codeLangs[l]));
    const behind = used.length >= 2 ? expected.filter((l) => codeLangs[l] < most / 2) : [];
    const lesson = lessonBy.get(n.id);
    const kinds = new Set(lesson?.sections.map((s) => s.kind) ?? []);
    const fc = flash.get(n.id) ?? 0;
    const gaps: string[] = [];
    if (!lesson) gaps.push("lesson");
    else if (lesson.missingKinds.length) gaps.push(`lesson sections: ${lesson.missingKinds.join(", ")}`);
    if (lesson && lesson.examples.length < 3) gaps.push(`${lesson.examples.length}/3 worked examples`);
    if (okGroups.size < TARGETS.bankedPerLeaf) gaps.push(`${okGroups.size}/${TARGETS.bankedPerLeaf} banked`);
    if (emptyCells) gaps.push(`${emptyCells} empty type×difficulty cells`);
    if (tpls.length < TARGETS.templatesPerLeaf && n.track !== "eng") gaps.push(`${tpls.length}/${TARGETS.templatesPerLeaf} templates`);
    if (fc < TARGETS.flashcardsPerLeaf) gaps.push(`${fc}/${TARGETS.flashcardsPerLeaf} flashcards`);
    if (behind.length) gaps.push(`languages behind: ${behind.map((l) => `${l} ${codeLangs[l]}/${most}`).join(", ")}`);
    const parts = [
      lesson ? (lesson.missingKinds.length ? 0.5 : 1) : 0,
      Math.min(1, okGroups.size / TARGETS.bankedPerLeaf),
      cells.length ? 1 - emptyCells / cells.length : 1,
      n.track === "eng" ? 1 : Math.min(1, tpls.length / TARGETS.templatesPerLeaf),
      Math.min(1, fc / TARGETS.flashcardsPerLeaf),
    ];
    return {
      id: n.id, title: n.title, track: n.track, tier: n.tier, weight: syl.effectiveWeight(n.id), lesson: !!lesson && lesson.missingKinds.length === 0,
      lessonMissing: lesson?.missingKinds ?? ["all"], workedExamples: lesson?.examples.length ?? 0, banked: okGroups.size, bankedRows: ok.length,
      pendingTheory: pending, cells, emptyCells, languages, codeLangs, langsBehind: behind, templates: tpls.length, poolInstances: pool, flashcards: fc,
      cheatSheet: kinds.has("cheat-sheet"), traps: kinds.has("traps"), gaps, score: parts.reduce((a, b) => a + b, 0) / parts.length,
    };
  });

  const p2 = nodes.filter((n) => n.track !== "eng");
  const totals = {
    paper2Leaves: p2.length,
    lessons: nodes.filter((n) => n.lesson).length,
    banked: p2.reduce((s, n) => s + n.banked, 0),
    bankedRows: nodes.reduce((s, n) => s + n.bankedRows, 0),
    pendingTheory: nodes.reduce((s, n) => s + n.pendingTheory, 0),
    templates: templates.length,
    pool: nodes.reduce((s, n) => s + n.poolInstances, 0),
    flashcards: [...flash.values()].reduce((a, b) => a + b, 0),
    // Paper 2 leaves only, to match paper2Leaves; Track E is reported separately.
    leavesDone: p2.filter((n) => n.gaps.length === 0).length,
    trackELeaves: nodes.length - p2.length,
    trackEDone: nodes.filter((n) => n.track === "eng" && n.gaps.length === 0).length,
    codingProblems: loadCodingFiles().problems.length,
    codeByLanguage: Object.fromEntries(CODE_LANGS.map((l) => [l, nodes.reduce((s, n) => s + (n.codeLangs[l] ?? 0), 0)])) as Record<string, number>,
    nodesLangBehind: nodes.filter((n) => n.langsBehind.length > 0).length,
  };
  const paper1 = {
    essayTopics: countJsonItems("english/essays"),
    modelEssays: countModelEssays(),
    precis: countJsonItems("english/precis"),
    comprehension: countJsonItems("english/comprehension"),
    drills: countJsonItems("english/drills"),
    knowledgeCards: countJsonItems("knowledge"),
    calibration: countJsonItems("english/calibration"),
  };
  // Biggest gaps in the highest-weightage tracks first (SPEC §9.6).
  const trackWeight: Record<string, number> = { ds: 0.4, algo: 0.3, oop: 0.2, str: 0.1, lang: 0.15, eng: 0.33 };
  const nextUp = [...nodes].sort((a, b) => (1 - b.score) * (trackWeight[b.track] ?? 0.1) * b.weight - (1 - a.score) * (trackWeight[a.track] ?? 0.1) * a.weight).slice(0, 10);
  return { nodes, totals, paper1, targets: TARGETS, nextUp };
}
