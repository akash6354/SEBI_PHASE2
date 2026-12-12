/** Lesson files: content/lessons/<node-id>.mdx with <Section> and <WorkedExample> blocks (SPEC §6.3). */
import fs from "node:fs";
import path from "node:path";
import YAML from "yaml";
import { CONTENT_DIR } from "./syllabus";
import { LessonFrontmatter, LESSON_SECTION_KINDS } from "./schemas";

export type LessonSectionMeta = { id: string; kind: string; title: string; subconcepts: string[] };
export type LessonExampleMeta = { id: string; title: string; subconcepts: string[]; section: string };
export type LessonMeta = {
  nodeId: string;
  title: string;
  version: string;
  file: string;
  body: string;
  sections: LessonSectionMeta[];
  examples: LessonExampleMeta[];
  /** Ids of questions embedded with <CheckYourself ids="…">. */
  checkIds: string[];
  /** Missing section kinds (Content Definition of Done). */
  missingKinds: string[];
};

const LESSON_DIR = path.join(CONTENT_DIR, "lessons");

function attr(tag: string, name: string): string | undefined {
  const m = tag.match(new RegExp(`\\b${name}="([^"]*)"`));
  return m?.[1];
}

export function parseLesson(file: string, raw: string): LessonMeta {
  const fm = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  if (!fm) throw new Error(`${file}: missing frontmatter`);
  const meta = LessonFrontmatter.parse(YAML.parse(fm[1]));
  const body = raw.slice(fm[0].length);
  const sections: LessonSectionMeta[] = [];
  const examples: LessonExampleMeta[] = [];
  const re = /<(Section|WorkedExample)\b([^>]*?)(\/?)>/g;
  let current = "";
  let m: RegExpExecArray | null;
  while ((m = re.exec(body))) {
    const tag = m[2];
    if (m[1] === "Section") {
      const id = attr(tag, "id"), kind = attr(tag, "kind"), title = attr(tag, "title");
      if (!id || !kind || !title) throw new Error(`${file}: <Section> needs id, kind and title`);
      if (!(LESSON_SECTION_KINDS as readonly string[]).includes(kind)) throw new Error(`${file}: unknown section kind ${kind}`);
      sections.push({ id, kind, title, subconcepts: (attr(tag, "subconcepts") ?? "").split(",").map((s) => s.trim()).filter(Boolean) });
      current = id;
    } else {
      const id = attr(tag, "id"), title = attr(tag, "title");
      if (!id || !title) throw new Error(`${file}: <WorkedExample> needs id and title`);
      examples.push({ id, title, subconcepts: (attr(tag, "subconcepts") ?? "").split(",").map((s) => s.trim()).filter(Boolean), section: current });
    }
  }
  const dup = (xs: string[]) => xs.find((x, i) => xs.indexOf(x) !== i);
  if (dup(sections.map((s) => s.id))) throw new Error(`${file}: duplicate section id ${dup(sections.map((s) => s.id))}`);
  if (dup(examples.map((s) => s.id))) throw new Error(`${file}: duplicate example id ${dup(examples.map((s) => s.id))}`);
  const checkIds = [...body.matchAll(/<CheckYourself\s+ids="([^"]+)"/g)].flatMap((x) => x[1].split(",").map((s) => s.trim()));
  const kinds = new Set(sections.map((s) => s.kind));
  const missingKinds = LESSON_SECTION_KINDS.filter((k) => !kinds.has(k) && k !== "complexity" && k !== "visual" && k !== "language-differences");
  return { nodeId: meta.node, title: meta.title, version: meta.version, file, body, sections, examples, checkIds, missingKinds };
}

export function loadLessons(): { lessons: LessonMeta[]; errors: string[] } {
  const lessons: LessonMeta[] = [];
  const errors: string[] = [];
  if (!fs.existsSync(LESSON_DIR)) return { lessons, errors };
  for (const f of fs.readdirSync(LESSON_DIR).filter((x) => x.endsWith(".mdx")).sort()) {
    try {
      const l = parseLesson(`lessons/${f}`, fs.readFileSync(path.join(LESSON_DIR, f), "utf8"));
      if (`${l.nodeId}.mdx` !== f) errors.push(`lessons/${f}: frontmatter node ${l.nodeId} does not match the file name`);
      lessons.push(l);
    } catch (e) {
      errors.push(e instanceof Error ? e.message : String(e));
    }
  }
  return { lessons, errors };
}

const cache = new Map<string, { at: number; l: LessonMeta | null }>();
export function getLesson(nodeId: string): LessonMeta | null {
  const ttl = process.env.NODE_ENV === "production" ? Infinity : 3000;
  const hit = cache.get(nodeId);
  if (hit && Date.now() - hit.at < ttl) return hit.l;
  const p = path.join(LESSON_DIR, `${nodeId}.mdx`);
  const l = fs.existsSync(p) ? parseLesson(`lessons/${nodeId}.mdx`, fs.readFileSync(p, "utf8")) : null;
  cache.set(nodeId, { at: Date.now(), l });
  return l;
}
