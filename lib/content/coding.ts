/** Coding problems loader (content/coding/<node-id>/*.json). Filled in by Milestone 5. */
import type { Syllabus } from "./syllabus";
import type { schema } from "@/lib/db";

export function loadCodingProblems(_syl: Syllabus): { problems: (typeof schema.codingProblems.$inferInsert)[]; errors: string[] } {
  void _syl;
  return { problems: [], errors: [] };
}
