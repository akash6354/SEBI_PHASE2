/**
 * npm run seed — loads /content into Postgres. Idempotent: re-running changes nothing unless content changed.
 * Validates everything with Zod and the cross-reference checks, and FAILS LOUDLY on any error.
 * Questions are marked verified only from the verification ledger (docs/DECISIONS.md D-011).
 */
import fs from "node:fs";
import path from "node:path";
import { sql as dsql, inArray, notInArray } from "drizzle-orm";
import { db, schema, sql } from "@/lib/db";
import { loadSyllabus, CONTENT_DIR } from "@/lib/content/syllabus";
import { loadAuthoredQuestions, type QuestionRow } from "@/lib/content/questions";
import { validateQuestionRefs } from "@/lib/content/validate";
import { loadLessons } from "@/lib/content/lessons";
import { FlashcardFile } from "@/lib/content/schemas";
import { readLedger, isVerified, readTraces } from "@/lib/verify/ledger";
import { loadTemplatePoolRows } from "@/lib/content/pool";
import { displayCode } from "@/lib/verify/verify-question";
import { loadWritingContent } from "@/lib/writing/content";
import { loadCodingProblems } from "@/lib/content/coding";

function fail(msgs: string[]): never {
  console.error(`\n✗ seed aborted — ${msgs.length} content error(s):\n  - ${msgs.slice(0, 100).join("\n  - ")}`);
  process.exit(1);
}

async function main() {
  const t0 = Date.now();
  const syl = loadSyllabus();
  const errors: string[] = [];

  const { rows: authored, errors: qErr } = loadAuthoredQuestions();
  errors.push(...qErr, ...validateQuestionRefs(authored, syl));
  const pool = await loadTemplatePoolRows(syl, { onlyMissing: false });
  errors.push(...pool.errors);
  if (pool.stale.length) console.warn(`! template pools out of date (run npm run content:pool): ${pool.stale.join(", ")}`);
  const { lessons, errors: lErr } = loadLessons();
  errors.push(...lErr);
  for (const l of lessons) if (!syl.byId.get(l.nodeId)?.isLeaf) errors.push(`${l.file}: node ${l.nodeId} is not a syllabus leaf`);

  const cards: (typeof schema.flashcards.$inferInsert)[] = [];
  const fcDir = path.join(CONTENT_DIR, "flashcards");
  if (fs.existsSync(fcDir))
    for (const f of fs.readdirSync(fcDir).filter((x) => x.endsWith(".json"))) {
      const parsed = FlashcardFile.safeParse(JSON.parse(fs.readFileSync(path.join(fcDir, f), "utf8")));
      if (!parsed.success) { errors.push(`flashcards/${f}: ${parsed.error.issues[0]?.message}`); continue; }
      if (!syl.byId.get(parsed.data.nodeId)?.isLeaf) errors.push(`flashcards/${f}: unknown leaf ${parsed.data.nodeId}`);
      for (const c of parsed.data.cards) cards.push({ id: c.id, nodeId: parsed.data.nodeId, front: c.front, back: c.back, tags: c.tags });
    }

  const writing = loadWritingContent(syl);
  errors.push(...writing.errors);
  const coding = loadCodingProblems(syl);
  errors.push(...coding.errors);
  if (errors.length) fail(errors);

  // ---- syllabus ----
  const nodeRows = syl.nodes.map((n) => ({
    id: n.id, track: n.track, parentId: n.parent, title: n.title, weight: n.weight, tier: n.tier, isLeaf: n.isLeaf,
    prerequisites: n.prerequisites, subconcepts: n.subconcepts.map((s) => ({ id: s, title: s.replace(/-/g, " ") })),
    applicableTypes: n.applicableQuestionTypes, applicableLanguages: n.applicableLanguages, order: n.recommendedOrder,
    description: n.description, keyPoints: n.keyPoints,
  }));
  await db.transaction(async (tx) => {
    for (let i = 0; i < nodeRows.length; i += 200) {
      await tx.insert(schema.syllabusNodes).values(nodeRows.slice(i, i + 200)).onConflictDoUpdate({
        target: schema.syllabusNodes.id,
        set: {
          track: dsql`excluded.track`, parentId: dsql`excluded.parent_id`, title: dsql`excluded.title`, weight: dsql`excluded.weight`,
          tier: dsql`excluded.tier`, isLeaf: dsql`excluded.is_leaf`, prerequisites: dsql`excluded.prerequisites`,
          subconcepts: dsql`excluded.subconcepts`, applicableTypes: dsql`excluded.applicable_types`,
          applicableLanguages: dsql`excluded.applicable_languages`, order: dsql`excluded."order"`,
          description: dsql`excluded.description`, keyPoints: dsql`excluded.key_points`,
        },
      });
    }
    await tx.delete(schema.syllabusNodes).where(notInArray(schema.syllabusNodes.id, nodeRows.map((n) => n.id)));

    // ---- lessons ----
    for (const l of lessons) {
      const v = { nodeId: l.nodeId, mdxPath: l.file, sections: l.sections, workedExamples: l.examples.length, version: l.version };
      await tx.insert(schema.lessons).values(v).onConflictDoUpdate({ target: schema.lessons.nodeId, set: v });
    }
    if (lessons.length) await tx.delete(schema.lessons).where(notInArray(schema.lessons.nodeId, lessons.map((l) => l.nodeId)));
    else await tx.delete(schema.lessons);

    // ---- flashcards ----
    for (const c of cards) await tx.insert(schema.flashcards).values(c).onConflictDoUpdate({ target: schema.flashcards.id, set: c });
    if (cards.length) await tx.delete(schema.flashcards).where(notInArray(schema.flashcards.id, cards.map((c) => c.id as string)));
  });

  // ---- questions ----
  const ledger = readLedger();
  const traces = readTraces();
  const all: QuestionRow[] = [...authored, ...pool.rows];
  const existing = new Map((await db.select({ id: schema.questions.id, status: schema.questions.status }).from(schema.questions)).map((r) => [r.id, r.status]));
  let verifiedCount = 0;
  const values = all.map((r) => {
    const v = r.preVerified ? { verifiedAt: r.preVerified.at, log: r.preVerified.log } : isVerified(ledger, r.id, r.contentHash);
    if (v) verifiedCount++;
    const prevStatus = existing.get(r.id);
    // Admin decisions (hidden by an issue report / sent to review) survive re-seeding; retired rows come back.
    const status = prevStatus === "hidden" || prevStatus === "review" ? prevStatus : "active";
    return {
      id: r.id, groupId: r.groupId, nodeIds: r.nodeIds, subconceptTags: r.subconceptTags, type: r.type, difficulty: r.difficulty,
      language: r.language, stem: r.stem, code: displayCode(r), options: r.options, explanation: r.explanation,
      watchedVars: r.watchedVars, lineTags: r.lineTags, trace: r.trace ?? traces[`${r.id}@${r.contentHash}`] ?? null, misconceptionTargets: r.misconceptionTargets, source: r.source,
      templateId: r.templateId, seed: r.seed, params: r.params ?? null,
      verified: !!v, verifiedAt: v ? new Date(v.verifiedAt) : null, verificationLog: v ? v.log : ledger[r.id]?.log ?? ["not verified yet"],
      status, contentHash: r.contentHash,
    };
  });
  for (let i = 0; i < values.length; i += 300) {
    await db.insert(schema.questions).values(values.slice(i, i + 300)).onConflictDoUpdate({
      target: schema.questions.id,
      set: {
        groupId: dsql`excluded.group_id`, nodeIds: dsql`excluded.node_ids`, subconceptTags: dsql`excluded.subconcept_tags`,
        type: dsql`excluded.type`, difficulty: dsql`excluded.difficulty`, language: dsql`excluded.language`, stem: dsql`excluded.stem`,
        code: dsql`excluded.code`, options: dsql`excluded.options`, explanation: dsql`excluded.explanation`,
        watchedVars: dsql`excluded.watched_vars`, lineTags: dsql`excluded.line_tags`, trace: dsql`excluded.trace`,
        misconceptionTargets: dsql`excluded.misconception_targets`, source: dsql`excluded.source`, templateId: dsql`excluded.template_id`,
        seed: dsql`excluded.seed`, params: dsql`excluded.params`, verified: dsql`excluded.verified`, verifiedAt: dsql`excluded.verified_at`,
        verificationLog: dsql`excluded.verification_log`, status: dsql`excluded.status`, contentHash: dsql`excluded.content_hash`,
      },
    });
  }
  // Questions removed from content are retired, not deleted: attempts and doubts still reference them.
  const ids = all.map((r) => r.id);
  const gone = [...existing.keys()].filter((id) => !ids.includes(id));
  if (gone.length) await db.update(schema.questions).set({ status: "retired" }).where(inArray(schema.questions.id, gone));

  // ---- writing tasks & coding problems ----
  for (const t of writing.tasks) await db.insert(schema.writingTasks).values(t).onConflictDoUpdate({ target: schema.writingTasks.id, set: t });
  for (const p of coding.problems) await db.insert(schema.codingProblems).values(p).onConflictDoUpdate({ target: schema.codingProblems.id, set: p });

  console.log(`✓ seed: ${syl.nodes.length} syllabus nodes (${syl.leaves.length} leaves), ${lessons.length} lessons, ${cards.length} flashcards,`);
  console.log(`        ${all.length} question rows (${verifiedCount} verified & servable, ${gone.length} retired), ${writing.tasks.length} writing tasks, ${coding.problems.length} coding problems — ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  await sql.end();
}

main().catch(async (e) => { console.error(e); await sql.end(); process.exit(1); });
