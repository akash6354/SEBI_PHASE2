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
  attempts: number;
  correct: number;
  /** Correct answers per language ("any" = language-neutral question). */
  correctByLang: Record<string, number>;
  /** Cell requirement met: ≥ minCorrect correct in at least one preferred language. */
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
      byKey.set(cellKey(t, d), { type: t, difficulty: d, available: 0, attempts: 0, correct: 0, correctByLang: {}, satisfied: false });

  for (const q of questions) {
    if (!q.nodeIds.includes(nodeId) || !inPreferredLanguages(q.language, preferredLanguages)) continue;
    const c = byKey.get(cellKey(q.type, q.difficulty));
    if (c) c.available++;
  }
  for (const a of attempts) {
    if (!a.nodeIds.includes(nodeId) || !inPreferredLanguages(a.language, preferredLanguages)) continue;
    const c = byKey.get(cellKey(a.type, a.difficulty));
    if (!c) continue;
    c.attempts++;
    if (a.isCorrect) {
      c.correct++;
      const k = a.language ?? "any";
      c.correctByLang[k] = (c.correctByLang[k] ?? 0) + 1;
    }
  }
  for (const c of byKey.values()) {
    const neutral = c.correctByLang["any"] ?? 0;
    // Language-neutral correct answers count toward every language.
    c.satisfied = preferredLanguages.some((l) => (c.correctByLang[l] ?? 0) + neutral >= minCorrectPerCell)
      || (preferredLanguages.length === 0 && neutral >= minCorrectPerCell);
  }
  return { cells: [...byKey.values()], byKey, applicableTypes };
}

/** Cells that count toward completion: applicable type and at least one verified question available. */
export function requiredCells(cov: Coverage): Cell[] {
  return cov.cells.filter((c) => c.available > 0);
}
