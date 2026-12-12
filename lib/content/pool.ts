/**
 * Parametric template instance pool (SPEC §9.2). Templates live in content/templates/<node-id>/*.ts;
 * verified instances are recorded in content/pool/<template-id>.json by `npm run content:pool`.
 * (Filled in by Milestone 2.)
 */
import type { Syllabus } from "./syllabus";
import type { QuestionRow } from "./questions";

export async function loadTemplatePoolRows(_syl: Syllabus, _opts: { onlyMissing: boolean }): Promise<{ rows: QuestionRow[]; templates: number }> {
  void _syl; void _opts;
  return { rows: [], templates: 0 };
}
