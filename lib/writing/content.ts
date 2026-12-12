/** Paper 1 content loader (essays, précis, comprehension, drills, rubrics, calibration). Filled in by Milestone 4. */
import type { Syllabus } from "@/lib/content/syllabus";
import type { schema } from "@/lib/db";

export function loadWritingContent(_syl: Syllabus): { tasks: (typeof schema.writingTasks.$inferInsert)[]; errors: string[] } {
  void _syl;
  return { tasks: [], errors: [] };
}
