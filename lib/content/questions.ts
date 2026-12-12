/** Loads authored questions (content/questions/<node-id>/*.json) and expands them into per-language rows. */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { CONTENT_DIR } from "./syllabus";
import { QuestionFile, type QuestionInput, type Lang, type QuestionType, type Difficulty } from "./schemas";

export type OptionRow = { id: string; text: string; isCorrect: boolean; misconceptionTag: string | null; whyWrong: string | null };

/** One servable row: a question in one language (or language-neutral). */
export type QuestionRow = {
  id: string;
  groupId: string;
  nodeIds: string[];
  subconceptTags: string[];
  type: QuestionType;
  difficulty: Difficulty;
  language: Lang | null;
  stem: string;
  code: string | null;
  options: OptionRow[]; // display order (deterministically shuffled)
  explanation: string;
  watchedVars: string[];
  lineTags: Record<string, string>;
  misconceptionTargets: string[];
  source: "authored" | "template";
  templateId: string | null;
  seed: number | null;
  contentHash: string;
  /** Recorded execution trace (template instances / Python harness). */
  trace?: unknown;
  params?: Record<string, unknown> | null;
  /** Template pool rows are verified by content:pool (not the ledger). */
  preVerified?: { at: string; log: string[] };
  /** The authored input, kept for the verifier. */
  input: QuestionInput;
  file: string;
};

export function hash(s: string): string {
  return crypto.createHash("sha256").update(s).digest("hex").slice(0, 16);
}

/** Deterministic Fisher–Yates driven by a string seed, so option order is stable per question. */
export function seededShuffle<T>(xs: T[], seed: string): T[] {
  const out = [...xs];
  let h = parseInt(hash(seed).slice(0, 8), 16) || 1;
  const rnd = () => {
    h ^= h << 13; h >>>= 0;
    h ^= h >>> 17;
    h ^= h << 5; h >>>= 0;
    return h / 0x100000000;
  };
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function expandQuestion(q: QuestionInput, folderNode: string, file: string): QuestionRow[] {
  const nodeIds = q.nodeIds ?? [folderNode];
  const misconceptionTargets = [...new Set(q.options.filter((o) => !o.correct && o.misconception).map((o) => o.misconception!))];
  const langs: (Lang | null)[] = q.variants ? (Object.keys(q.variants) as Lang[]) : [null];
  return langs.map((lang) => {
    const v = lang && q.variants ? q.variants[lang] : undefined;
    const optionsAuthored: OptionRow[] = q.options.map((o, i) => ({
      id: `o${i}`,
      text: v?.optionTexts?.[i] ?? o.text,
      isCorrect: o.correct,
      misconceptionTag: o.correct ? null : o.misconception,
      whyWrong: o.correct ? null : o.whyWrong,
    }));
    const id = lang ? `${q.id}.${lang}` : q.id;
    const code = v?.code ?? q.code ?? null;
    const contentHash = hash(JSON.stringify({ stem: q.stem, code, options: optionsAuthored, verify: q.verify, v, explanation: q.explanation }));
    return {
      id,
      groupId: q.id,
      nodeIds,
      subconceptTags: q.subconcepts,
      type: q.type,
      difficulty: q.difficulty,
      language: lang,
      stem: q.stem,
      code,
      options: seededShuffle(optionsAuthored, id),
      explanation: q.explanation,
      watchedVars: q.watchedVars,
      lineTags: v?.lineTags ?? {},
      misconceptionTargets,
      source: "authored",
      templateId: null,
      seed: null,
      contentHash,
      input: q,
      file,
    };
  });
}

export type LoadedQuestions = { rows: QuestionRow[]; errors: string[]; files: number };

export function loadAuthoredQuestions(dir = path.join(CONTENT_DIR, "questions")): LoadedQuestions {
  const rows: QuestionRow[] = [];
  const errors: string[] = [];
  let files = 0;
  if (!fs.existsSync(dir)) return { rows, errors, files };
  const seen = new Set<string>();
  for (const node of fs.readdirSync(dir).sort()) {
    const nodeDir = path.join(dir, node);
    if (!fs.statSync(nodeDir).isDirectory()) continue;
    for (const f of fs.readdirSync(nodeDir).filter((x) => x.endsWith(".json")).sort()) {
      files++;
      const rel = `questions/${node}/${f}`;
      let raw: unknown;
      try {
        raw = JSON.parse(fs.readFileSync(path.join(nodeDir, f), "utf8"));
      } catch (e) {
        errors.push(`${rel}: invalid JSON (${e instanceof Error ? e.message : e})`);
        continue;
      }
      const parsed = QuestionFile.safeParse(raw);
      if (!parsed.success) {
        for (const i of parsed.error.issues.slice(0, 10)) errors.push(`${rel} [${i.path.join(".")}]: ${i.message}`);
        continue;
      }
      for (const q of parsed.data) {
        if (seen.has(q.id)) errors.push(`${rel}: duplicate question id ${q.id}`);
        seen.add(q.id);
        rows.push(...expandQuestion(q, node, rel));
      }
    }
  }
  return { rows, errors, files };
}
