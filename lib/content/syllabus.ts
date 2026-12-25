/** Loads and validates the syllabus map from content/syllabus/*.yaml. */
import fs from "node:fs";
import path from "node:path";
import YAML from "yaml";
import {
  SyllabusFile, MisconceptionsFile, type SyllabusNode, type Misconception, type QuestionType, type Lang,
} from "./schemas";

export const CONTENT_DIR = path.join(process.cwd(), "content");

export type Syllabus = {
  nodes: SyllabusNode[];
  byId: Map<string, SyllabusNode>;
  children: Map<string, SyllabusNode[]>;
  leaves: SyllabusNode[];
  misconceptions: Map<string, Misconception>;
  /** Effective weight of a node within its track (product of normalised sibling weights). */
  effectiveWeight: (id: string) => number;
  /** Chain from the track root to the node. */
  ancestors: (id: string) => SyllabusNode[];
  trackOf: (id: string) => string;
};

export function loadSyllabus(dir = path.join(CONTENT_DIR, "syllabus")): Syllabus {
  const files = fs.readdirSync(dir).filter((f) => f.startsWith("track-") && f.endsWith(".yaml")).sort();
  const nodes: SyllabusNode[] = [];
  const errors: string[] = [];

  for (const f of files) {
    const raw = YAML.parse(fs.readFileSync(path.join(dir, f), "utf8"));
    const parsed = SyllabusFile.safeParse(raw);
    if (!parsed.success) {
      errors.push(`${f}: ${parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`);
      continue;
    }
    const file = parsed.data;
    const parentIds = new Set(file.nodes.map((n) => n.parent).filter(Boolean));
    for (const n of file.nodes) {
      const isLeaf = !parentIds.has(n.id);
      nodes.push({
        id: n.id,
        track: file.track,
        parent: n.parent ?? null,
        title: n.title,
        weight: n.weight,
        tier: n.tier ?? file.tier,
        isLeaf,
        prerequisites: n.prerequisites,
        subconcepts: n.subconcepts,
        applicableQuestionTypes: (isLeaf ? (n.types ?? file.defaults.types ?? []) : []) as QuestionType[],
        applicableLanguages: (n.applicableLanguages ?? file.defaults.applicableLanguages ?? []) as Lang[],
        balanceLanguages: (n.balanceLanguages ?? []) as Lang[],
        recommendedOrder: n.order ?? 0,
        keyPoints: n.keyPoints,
        description: n.description ?? "",
      });
    }
  }

  const byId = new Map<string, SyllabusNode>();
  for (const n of nodes) {
    if (byId.has(n.id)) errors.push(`duplicate node id ${n.id}`);
    byId.set(n.id, n);
  }
  const children = new Map<string, SyllabusNode[]>();
  for (const n of nodes) {
    if (n.parent) {
      if (!byId.has(n.parent)) errors.push(`${n.id}: unknown parent ${n.parent}`);
      children.set(n.parent, [...(children.get(n.parent) ?? []), n]);
    }
    for (const p of n.prerequisites) if (!byId.has(p)) errors.push(`${n.id}: unknown prerequisite ${p}`);
    if (n.isLeaf && n.subconcepts.length === 0) errors.push(`${n.id}: leaf without subconcepts`);
    if (n.isLeaf && n.applicableQuestionTypes.length === 0) errors.push(`${n.id}: leaf without applicable question types`);
  }
  // prerequisite cycles
  const state = new Map<string, number>();
  const visit = (id: string, stack: string[]) => {
    if (state.get(id) === 2) return;
    if (state.get(id) === 1) { errors.push(`prerequisite cycle: ${[...stack, id].join(" -> ")}`); return; }
    state.set(id, 1);
    for (const p of byId.get(id)?.prerequisites ?? []) visit(p, [...stack, id]);
    state.set(id, 2);
  };
  for (const n of nodes) visit(n.id, []);

  const mRaw = YAML.parse(fs.readFileSync(path.join(dir, "misconceptions.yaml"), "utf8"));
  const mParsed = MisconceptionsFile.safeParse(mRaw);
  const misconceptions = new Map<string, Misconception>();
  if (!mParsed.success) errors.push(`misconceptions.yaml: ${mParsed.error.message}`);
  else
    for (const m of mParsed.data.misconceptions) {
      if (misconceptions.has(m.id)) errors.push(`duplicate misconception ${m.id}`);
      if (m.owner && !byId.has(m.owner)) errors.push(`misconception ${m.id}: unknown owner ${m.owner}`);
      misconceptions.set(m.id, m);
    }

  if (errors.length) throw new Error(`Syllabus validation failed:\n  - ${errors.join("\n  - ")}`);

  const ancestors = (id: string): SyllabusNode[] => {
    const out: SyllabusNode[] = [];
    let cur = byId.get(id);
    while (cur) { out.unshift(cur); cur = cur.parent ? byId.get(cur.parent) : undefined; }
    return out;
  };
  const effectiveWeight = (id: string): number => {
    let w = 1;
    for (const n of ancestors(id)) {
      if (!n.parent) continue;
      const sibs = children.get(n.parent) ?? [n];
      const total = sibs.reduce((s, x) => s + x.weight, 0);
      w *= n.weight / total;
    }
    return w;
  };

  const leaves = nodes.filter((n) => n.isLeaf).sort((a, b) => a.recommendedOrder - b.recommendedOrder);
  return { nodes, byId, children, leaves, misconceptions, effectiveWeight, ancestors, trackOf: (id) => byId.get(id)?.track ?? "" };
}

let cached: { at: number; s: Syllabus } | null = null;
/** Cached syllabus for the server (reloads in dev every 5 s so content edits show up). */
export function getSyllabus(): Syllabus {
  const ttl = process.env.NODE_ENV === "production" ? Infinity : 5000;
  if (!cached || Date.now() - cached.at > ttl) cached = { at: Date.now(), s: loadSyllabus() };
  return cached.s;
}

export const TRACKS = [
  { id: "lang", title: "Language Core", paper: "paper2" },
  { id: "ds", title: "Data Structures", paper: "paper2" },
  { id: "algo", title: "Algorithms", paper: "paper2" },
  { id: "oop", title: "OOP", paper: "paper2" },
  { id: "str", title: "Strings", paper: "paper2" },
  { id: "eng", title: "English", paper: "paper1" },
  { id: "ext", title: "Extended", paper: "paper2" },
] as const;
