/** Paper 1 content: essays, précis, comprehension, drills, rubrics, calibration and the knowledge bank (SPEC §7, §9.1). */
import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { CONTENT_DIR, type Syllabus } from "@/lib/content/syllabus";
import type { schema } from "@/lib/db";

const kebab = z.string().regex(/^[a-z0-9]+(?:[.-][a-z0-9]+)*$/);

export const EssayTask = z.object({
  id: kebab,
  topic: z.string().min(10),
  theme: z.string(),
  essayType: z.enum(["argumentative", "discursive", "opinion"]),
  outlineHints: z.array(z.string()).min(2),
  modelEssay: z.string().optional(),
  nodeIds: z.array(kebab).default(["eng.essay.analysis-outline"]),
});
export const PrecisTask = z.object({
  id: kebab,
  title: z.string(),
  passage: z.string().min(200),
  modelPrecis: z.string(),
  modelTitle: z.string(),
  keyPoints: z.array(z.string()).min(3),
  nodeIds: z.array(kebab).default(["eng.precis.compression"]),
});
export const ComprehensionTask = z.object({
  id: kebab,
  title: z.string(),
  passage: z.string().min(200),
  questions: z.array(z.object({ q: z.string(), marks: z.number().positive(), wordLimit: z.number().int().positive().optional(), modelAnswer: z.string(), keyPoints: z.array(z.string()).min(1) })).min(4).max(6),
  nodeIds: z.array(kebab).default(["eng.rc.own-words"]),
});
export const Drill = z.object({
  id: kebab,
  nodeId: kebab,
  kind: z.enum(["sentence_correction", "error_spotting", "fill_blank", "vocab_context", "paraphrase", "concision", "main_idea", "outline", "intro_conclusion", "precis_steps"]),
  prompt: z.string(),
  text: z.string().optional(), // sentence / passage the drill works on
  options: z.array(z.string()).optional(), // choice drills
  answer: z.string(), // correct option text, or a model answer for open drills
  explanation: z.string(),
  category: z.string().optional(), // grammar error category
});
export const RubricFile = z.object({
  kind: z.enum(["essay", "precis", "comprehension"]),
  total: z.number().positive(),
  criteria: z.array(z.object({ id: kebab, label: z.string(), max: z.number().positive(), guide: z.string() })).min(1),
});
export const Calibration = z.object({
  id: kebab,
  kind: z.enum(["essay", "precis", "comprehension"]),
  taskId: kebab,
  answer: z.string(),
  target: z.record(z.string(), z.number()),
  note: z.string().optional(),
});
export const KnowledgeCard = z.object({
  id: kebab,
  theme: z.string(),
  title: z.string(),
  arguments: z.array(z.string()).min(1),
  angles: z.array(z.string()).default([]),
  examples: z.array(z.string()).default([]),
  figures: z.array(z.object({ text: z.string(), source: z.string().optional() })).default([]),
});

export type EssayTask = z.infer<typeof EssayTask>;
export type PrecisTask = z.infer<typeof PrecisTask>;
export type ComprehensionTask = z.infer<typeof ComprehensionTask>;
export type Drill = z.infer<typeof Drill>;
export type Rubric = z.infer<typeof RubricFile>;
export type KnowledgeCard = z.infer<typeof KnowledgeCard> & { needsReview: boolean };

const ENG = path.join(CONTENT_DIR, "english");

function readArrayDir<T>(dir: string, schemaZ: z.ZodType<T>, errors: string[]): T[] {
  const out: T[] = [];
  if (!fs.existsSync(dir)) return out;
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json")).sort()) {
    const rel = path.relative(CONTENT_DIR, path.join(dir, f)).replace(/\\/g, "/");
    try {
      const raw = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
      for (const [i, item] of (Array.isArray(raw) ? raw : [raw]).entries()) {
        const p = schemaZ.safeParse(item);
        if (p.success) out.push(p.data);
        else errors.push(`${rel}[${i}]: ${p.error.issues.slice(0, 3).map((x) => `${x.path.join(".")}: ${x.message}`).join("; ")}`);
      }
    } catch (e) {
      errors.push(`${rel}: ${e instanceof Error ? e.message : e}`);
    }
  }
  return out;
}

export function loadEnglish() {
  const errors: string[] = [];
  const essays = readArrayDir(path.join(ENG, "essays"), EssayTask, errors);
  const precis = readArrayDir(path.join(ENG, "precis"), PrecisTask, errors);
  const comprehension = readArrayDir(path.join(ENG, "comprehension"), ComprehensionTask, errors);
  const drills = readArrayDir(path.join(ENG, "drills"), Drill, errors);
  const rubrics = readArrayDir(path.join(ENG, "rubrics"), RubricFile, errors);
  const calibration = readArrayDir(path.join(ENG, "calibration"), Calibration, errors);
  // Any specific figure must carry a source, or the card is flagged needs_review (SPEC §7.6).
  const knowledge: KnowledgeCard[] = readArrayDir(path.join(CONTENT_DIR, "knowledge"), KnowledgeCard, errors).map((k) => ({ ...k, needsReview: k.figures.some((f) => !f.source) }));
  return { essays, precis, comprehension, drills, rubrics, calibration, knowledge, errors };
}

let cache: { at: number; v: ReturnType<typeof loadEnglish> } | null = null;
export function getEnglish() {
  const ttl = process.env.NODE_ENV === "production" ? Infinity : 5000;
  if (!cache || Date.now() - cache.at > ttl) cache = { at: Date.now(), v: loadEnglish() };
  return cache.v;
}

export function loadWritingContent(syl: Syllabus): { tasks: (typeof schema.writingTasks.$inferInsert)[]; errors: string[] } {
  const e = loadEnglish();
  const errors = [...e.errors];
  const check = (id: string, nodeIds: string[]) => { for (const n of nodeIds) if (!syl.byId.get(n)?.isLeaf) errors.push(`english ${id}: unknown leaf ${n}`); };
  const tasks: (typeof schema.writingTasks.$inferInsert)[] = [];
  const seen = new Set<string>();
  const add = (id: string, kind: string, content: Record<string, unknown>, nodeIds: string[]) => {
    if (seen.has(id)) errors.push(`english: duplicate id ${id}`);
    seen.add(id);
    check(id, nodeIds);
    tasks.push({ id, kind, content, nodeIds });
  };
  for (const t of e.essays) add(t.id, "essay", t, t.nodeIds);
  for (const t of e.precis) add(t.id, "precis", t, t.nodeIds);
  for (const t of e.comprehension) add(t.id, "comprehension", t, t.nodeIds);
  for (const d of e.drills) add(d.id, "drill", d, [d.nodeId]);
  for (const k of ["essay", "precis", "comprehension"]) if (!e.rubrics.some((r) => r.kind === k)) errors.push(`english/rubrics: missing ${k} rubric`);
  for (const r of e.rubrics) {
    const sum = r.criteria.reduce((s, c) => s + c.max, 0);
    if (r.kind !== "comprehension" && sum !== r.total) errors.push(`english/rubrics ${r.kind}: criteria add up to ${sum}, not ${r.total}`);
  }
  return { tasks, errors };
}
