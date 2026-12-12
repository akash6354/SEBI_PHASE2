/**
 * The exam pattern (SPEC §3). Defaults live in config/exam.config.json; edits from Settings/Admin are stored
 * in app_config and override the file (docs/DECISIONS.md D-006). Everything reads through here.
 */
import "server-only";
import fs from "node:fs";
import path from "node:path";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/lib/db";

const Section = z.object({
  id: z.string(),
  title: z.string(),
  kind: z.enum(["essay", "precis", "comprehension", "mcq", "coding", "descriptive"]),
  marks: z.number().nonnegative(),
  questions: z.number().int().positive().optional(),
  marksPerQuestion: z.number().positive().optional(),
  negativeMarking: z.number().nonnegative().optional(),
  suggestedMinutes: z.number().positive().optional(),
  wordTarget: z.number().int().positive().optional(),
  wordLimit: z.number().int().positive().optional(),
  compressionTarget: z.number().positive().optional(),
});

const Paper = z.object({
  id: z.string(),
  title: z.string(),
  weight: z.number().min(0).max(1),
  durationMinutes: z.number().positive(),
  sectionalCutoffPercent: z.number().min(0).max(100),
  totalMarks: z.number().positive(),
  format: z.string(),
  sections: z.array(Section).min(1),
  syllabusWeightage: z.record(z.string(), z.number()).optional(),
  offeredLanguages: z.array(z.string()).optional(),
});

export const ExamConfig = z.object({
  $comment: z.string().optional(),
  examName: z.string(),
  phase2: z.object({ aggregateCutoffPercent: z.number().min(0).max(100), papers: z.array(Paper).min(1) }),
  mockFormats: z.record(z.string(), z.record(z.string(), z.unknown())),
  activeMockFormat: z.string(),
  weeklyTest: z.object({ dayOfWeek: z.number().int().min(0).max(6), questions: z.number().int().positive(), durationMinutes: z.number().positive() }),
  speedSprint: z.object({ questions: z.number().int().positive(), targetSecondsPerQuestion: z.number().positive() }),
});
export type ExamConfig = z.infer<typeof ExamConfig>;

const FILE = path.join(process.cwd(), "config", "exam.config.json");

export function readExamConfigFile(): ExamConfig {
  return ExamConfig.parse(JSON.parse(fs.readFileSync(FILE, "utf8")));
}

export async function readExamConfig(): Promise<ExamConfig> {
  try {
    const row = await db.query.appConfig.findFirst({ where: eq(schema.appConfig.key, "exam") });
    if (row) {
      const parsed = ExamConfig.safeParse(row.value);
      if (parsed.success) return parsed.data;
    }
  } catch {
    // DB unavailable: fall back to the file.
  }
  return readExamConfigFile();
}

export async function writeExamConfig(value: unknown): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = ExamConfig.safeParse(value);
  if (!parsed.success) return { ok: false, error: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") };
  await db
    .insert(schema.appConfig)
    .values({ key: "exam", value: parsed.data })
    .onConflictDoUpdate({ target: schema.appConfig.key, set: { value: parsed.data, updatedAt: new Date() } });
  return { ok: true };
}

export async function resetExamConfig() {
  await db.delete(schema.appConfig).where(eq(schema.appConfig.key, "exam"));
}

export function paper(cfg: ExamConfig, id: "paper1" | "paper2") {
  return cfg.phase2.papers.find((p) => p.id === id);
}
