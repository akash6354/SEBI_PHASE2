/** Coverage matrix: applicable question types × difficulty (SPEC §6.5). Pure. */
import { DIFFICULTIES, type Difficulty, type QuestionType } from "@/lib/content/schemas";
import type { AttemptFact, QuestionMeta } from "./types";

export type CellKey = `${QuestionType}|${Difficulty}`;
export const cellKey = (t: QuestionType, d: Difficulty): CellKey => `${t}|${d}`;

export type Cell = {
  type: QuestionType;
  difficulty: Difficulty;
  /** Verified questions available for this cell in the learner's languages. */
  available: number;
  /** Distinct question groups available (a group = one concept in several languages). */
  availableGroups: number;
  attempts: number;
  correct: number;
  /** Correct answers per language ("any" = language-neutral question). */
  correctByLang: Record<string, number>;
  /** Distinct question groups answered correctly in a preferred language. */
  correctGroups: number;
  /** Cell requirement met: ≥ minCorrect correct answers on distinct groups, in preferred languages (D-007). */
  satisfied: boolean;
};

export type Coverage = { cells: Cell[]; byKey: Map<CellKey, Cell>; applicableTypes: QuestionType[] };

/** Does a question in `lang` count for the learner's preferred languages? Language-neutral questions always do. */
export function inPreferredLanguages(lang: string | null, preferred: readonly string[]): boolean {
  return lang === null || preferred.includes(lang);
}

/**
 * Builds the matrix for one leaf. Cells with no available verified content are still shown but
 * are not "applicable" for completion (see docs/DECISIONS.md D-008).
 */
export function computeCoverage(params: {
  nodeId: string;
  applicableTypes: QuestionType[];
  questions: QuestionMeta[]; // verified + active questions mapped to this node
  attempts: AttemptFact[]; // all of the learner's attempts (any mode) on this node
  preferredLanguages: readonly string[];
  minCorrectPerCell: number;
}): Coverage {
  const { applicableTypes, questions, attempts, preferredLanguages, minCorrectPerCell, nodeId } = params;
  const byKey = new Map<CellKey, Cell>();
  for (const t of applicableTypes)
    for (const d of DIFFICULTIES)
      byKey.set(cellKey(t, d), { type: t, difficulty: d, available: 0, attempts: 0, correct: 0, correctByLang: {}, correctGroups: 0, availableGroups: 0, satisfied: false });

  const availGroups = new Map<CellKey, Set<string>>();
  for (const q of questions) {
    if (!q.nodeIds.includes(nodeId) || !inPreferredLanguages(q.language, preferredLanguages)) continue;
    const key = cellKey(q.type, q.difficulty);
    const c = byKey.get(key);
    if (!c) continue;
    c.available++;
    availGroups.set(key, (availGroups.get(key) ?? new Set<string>()).add(q.groupId));
  }
  const groups = new Map<CellKey, Set<string>>();
  for (const a of attempts) {
    if (!a.nodeIds.includes(nodeId) || !inPreferredLanguages(a.language, preferredLanguages)) continue;
    const c = byKey.get(cellKey(a.type, a.difficulty));
    if (!c) continue;
    c.attempts++;
    if (a.isCorrect) {
      c.correct++;
      const k = a.language ?? "any";
      c.correctByLang[k] = (c.correctByLang[k] ?? 0) + 1;
      const key = cellKey(a.type, a.difficulty);
      groups.set(key, (groups.get(key) ?? new Set<string>()).add(a.groupId));
    }
  }
  for (const [k, c] of byKey) {
    // Two correct answers to the same question in two languages count once: the learner must show the
    // idea on two different questions (D-007).
    c.correctGroups = groups.get(k)?.size ?? 0;
    c.availableGroups = availGroups.get(k)?.size ?? 0;
    // While content is thin, a cell with fewer groups than the target needs all of them (D-008).
    c.satisfied = c.availableGroups > 0 && c.correctGroups >= Math.min(minCorrectPerCell, c.availableGroups);
  }
  return { cells: [...byKey.values()], byKey, applicableTypes };
}

/** Cells that count toward completion: applicable type and at least one verified question available. */
export function requiredCells(cov: Coverage): Cell[] {
  return cov.cells.filter((c) => c.available > 0);
}
