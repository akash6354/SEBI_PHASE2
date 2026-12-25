/** Zod schemas for every content file (SPEC §9.1). The seed fails loudly on any violation. */
import { z } from "zod";

export const LANGS = ["c", "cpp", "java", "python"] as const;
export const Lang = z.enum(LANGS);
export type Lang = z.infer<typeof Lang>;

export const CODE_TYPES = [
  "output", "trace", "bug", "error_class", "syntax", "fill_line", "compute",
  "logic_flow", "complexity", "data_analysis", "equivalence", "concept", "coding",
] as const;
export const ENGLISH_TYPES = [
  "sentence_correction", "error_spotting", "fill_blank", "vocab_context", "paraphrase", "concision",
  "main_idea", "outline", "intro_conclusion", "precis_steps", "essay", "precis", "comprehension",
] as const;
export const QUESTION_TYPES = [...CODE_TYPES, ...ENGLISH_TYPES] as const;
export const QuestionType = z.enum(QUESTION_TYPES);
export type QuestionType = z.infer<typeof QuestionType>;

export const TYPE_LABEL: Record<QuestionType, string> = {
  output: "Output prediction", trace: "Trace state", bug: "Bug finding", error_class: "Error classification",
  syntax: "Syntax", fill_line: "Fill the missing line", compute: "What does it compute", logic_flow: "Logic flow",
  complexity: "Complexity", data_analysis: "Data analysis", equivalence: "Code equivalence", concept: "Concept / theory",
  coding: "Coding problem", sentence_correction: "Sentence correction", error_spotting: "Error spotting",
  fill_blank: "Fill in the blank", vocab_context: "Vocabulary in context", paraphrase: "Paraphrase",
  concision: "Concision", main_idea: "Main idea", outline: "Essay outline", intro_conclusion: "Intro / conclusion",
  precis_steps: "Précis in steps", essay: "Essay", precis: "Précis", comprehension: "Comprehension",
};

/** Types that can be served as an MCQ in the question player (others are writing tasks / coding mode). */
export const MCQ_TYPES: QuestionType[] = [
  "output", "trace", "bug", "error_class", "syntax", "fill_line", "compute", "logic_flow", "complexity",
  "data_analysis", "equivalence", "concept", "sentence_correction", "error_spotting", "fill_blank",
  "vocab_context", "main_idea",
  // Banked English questions of these types are multiple-choice too (every question has options), so they are
  // served in the player and count towards coverage cells (D-030). "essay" and "precis" stay writing tasks.
  "intro_conclusion", "outline", "precis_steps", "comprehension", "paraphrase", "concision",
];

export const DIFFICULTIES = ["easy", "medium", "hard", "exam_plus"] as const;
export const Difficulty = z.enum(DIFFICULTIES);
export type Difficulty = z.infer<typeof Difficulty>;

const kebab = z.string().regex(/^[a-z0-9]+(?:[.-][a-z0-9]+)*$/, "must be lowercase kebab/dot case");

/* ---------------- syllabus ---------------- */

export const SyllabusNodeInput = z.object({
  id: kebab,
  parent: kebab.optional(),
  title: z.string().min(2),
  weight: z.number().positive().default(1),
  order: z.number().int().optional(),
  prerequisites: z.array(kebab).default([]),
  subconcepts: z.array(kebab).default([]),
  types: z.array(QuestionType).optional(),
  applicableLanguages: z.array(Lang).optional(),
  // Languages the topic is really ABOUT, used only by the language-balance check (D-037); others may still appear.
  balanceLanguages: z.array(Lang).optional(),
  keyPoints: z.array(z.string()).default([]),
  description: z.string().optional(),
  tier: z.enum(["core", "supporting", "extended"]).optional(),
});

export const SyllabusFile = z.object({
  track: z.enum(["lang", "ds", "algo", "oop", "str", "ext", "eng"]),
  title: z.string(),
  tier: z.enum(["core", "supporting", "extended"]),
  defaults: z.object({ applicableLanguages: z.array(Lang).optional(), types: z.array(QuestionType).optional() }).default({}),
  nodes: z.array(SyllabusNodeInput).min(1),
});

export type SyllabusNode = {
  id: string;
  track: string;
  parent: string | null;
  title: string;
  weight: number; // relative weight among siblings
  tier: "core" | "supporting" | "extended";
  isLeaf: boolean;
  prerequisites: string[];
  subconcepts: string[];
  applicableQuestionTypes: QuestionType[];
  applicableLanguages: Lang[];
  balanceLanguages: Lang[];
  recommendedOrder: number;
  keyPoints: string[];
  description: string;
};

export const MisconceptionsFile = z.object({
  misconceptions: z.array(
    z.object({
      id: kebab,
      title: z.string(),
      owner: kebab.nullable(),
      lesson: z.string().nullable(),
      belief: z.string(),
    }),
  ),
});
export type Misconception = z.infer<typeof MisconceptionsFile>["misconceptions"][number];

/* ---------------- questions (authored) ---------------- */

/** Code may be written as one string or as an array of lines (joined with "\n"). */
export const CodeText = z.union([z.string().min(1), z.array(z.string()).min(1)]).transform((v) => (Array.isArray(v) ? v.join("\n") : v));

/** Per-language code with line-level concept tags ("4": "post-increment-value"). */
export const CodeVariant = z.object({
  code: CodeText,
  lineTags: z.record(z.string().regex(/^\d+$/), kebab).default({}),
  /** Optional per-language option texts when the output differs by language (e.g. formatting). */
  optionTexts: z.array(z.string()).optional(),
  /** For trace questions: code that prints the traced value instead of (or in addition to) the original. */
  verifyCode: CodeText.optional(),
  /** Bug questions: the 1-based line that the fix changes (verified by diffing buggy vs fixed). */
  bugLine: z.number().int().positive().optional(),
  /** gcc warning flags that are the point of the question (e.g. "-Wparentheses"); any other warning rejects it. */
  allowWarnings: z.array(z.string()).default([]),
});

export const OptionInput = z.object({
  text: z.string().min(1),
  correct: z.boolean().default(false),
  misconception: kebab.nullable().default(null),
  whyWrong: z.string().nullable().default(null),
  /** For fill_line / syntax / equivalence: the per-language code this option stands for, verified by execution. */
  code: z.partialRecord(Lang, CodeText).optional(),
});

/** One expected output for all languages, or one per language. */
export const ExpectedOutput = z.union([z.string(), z.partialRecord(Lang, z.string())]);
export function expectedFor(e: z.infer<typeof ExpectedOutput>, lang: Lang): string | undefined {
  return typeof e === "string" ? e : e[lang];
}

export const Verification = z.discriminatedUnion("kind", [
  /** stdout of each variant must equal the correct option text (normalised). */
  z.object({ kind: z.literal("output") }),
  /** stdout of verifyCode (per variant) must equal the correct option text. */
  z.object({ kind: z.literal("verify_code") }),
  /** Execution outcome (compile_error | runtime_error | infinite_loop | ok) must match the correct option's outcome. */
  z.object({ kind: z.literal("error_class"), outcomes: z.record(z.string(), z.enum(["compile_error", "runtime_error", "infinite_loop", "ok"])) }),
  /** Each option's code is spliced at a placeholder; only the correct one yields expectedOutput. */
  z.object({ kind: z.literal("fill_line"), placeholder: z.string().default("/*__BLANK__*/"), expectedOutput: ExpectedOutput }),
  /** Exactly the correct option's snippet compiles/runs without error. */
  z.object({ kind: z.literal("syntax") }),
  /** Buggy code output != expectedOutput; `fixed` code output == expectedOutput. */
  z.object({ kind: z.literal("bug"), expectedOutput: ExpectedOutput, fixed: z.partialRecord(Lang, CodeText) }),
  /** Options are snippets; the correct option lists exactly the ones whose outputs match the reference. */
  z.object({ kind: z.literal("equivalence") }),
  /**
   * "What does this function compute": the variant's verifyCode prints the function's results on fixed inputs;
   * each option carries a reference program (option.code) printing what that description would give.
   * Exactly the keyed option must agree.
   */
  z.object({ kind: z.literal("compute") }),
  /** Theory: two independent blind passes must agree with the key (SPEC §9.3). */
  z.object({ kind: z.literal("theory") }),
  /**
   * A language-neutral question whose answer is computable (a conversion, a value, an array…): this Python
   * program, run in Piston, must print exactly the keyed option and no wrong option (D-018).
   */
  z.object({ kind: z.literal("reference"), code: CodeText }),
]);
export type Verification = z.infer<typeof Verification>;

const THEORY_BY_DEFAULT = new Set<string>(["concept", "complexity", ...ENGLISH_TYPES]);
/** verify defaults by type: theory for concept/complexity/English, otherwise execution output. */
function withDefaultVerify(v: unknown): unknown {
  if (v && typeof v === "object" && !("verify" in v)) {
    const t = (v as { type?: string }).type ?? "";
    const variants = Object.values((v as { variants?: Record<string, { verifyCode?: unknown }> }).variants ?? {});
    const hasVerifyCode = variants.some((x) => x && x.verifyCode !== undefined);
    const kind = THEORY_BY_DEFAULT.has(t) ? "theory" : t === "compute" ? "compute" : hasVerifyCode ? "verify_code" : "output";
    return { ...v, verify: { kind } };
  }
  return v;
}

export const QuestionInput = z.preprocess(withDefaultVerify, z
  .object({
    id: kebab,
    nodeIds: z.array(kebab).min(1).optional(), // defaults to the folder's node
    subconcepts: z.array(kebab).min(1),
    type: QuestionType,
    difficulty: Difficulty,
    stem: z.string().min(5),
    /** Language-neutral questions omit variants. */
    variants: z.partialRecord(Lang, CodeVariant).optional(),
    /** Code shown for language-neutral questions (pseudo-code, JSON, regex…), if any. */
    code: CodeText.optional(),
    options: z.array(OptionInput).min(2).max(5),
    explanation: z.string().min(10),
    watchedVars: z.array(z.string()).default([]),
    verify: Verification,
    tags: z.array(z.string()).default([]),
  })
  .superRefine((q, ctx) => {
    const correct = q.options.filter((o) => o.correct).length;
    if (correct !== 1) ctx.addIssue({ code: "custom", message: `exactly one correct option required (found ${correct})` });
    q.options.forEach((o, i) => {
      if (!o.correct && !o.misconception) ctx.addIssue({ code: "custom", message: `option ${i} is wrong but has no misconception tag` });
      if (!o.correct && !o.whyWrong) ctx.addIssue({ code: "custom", message: `option ${i} is wrong but has no whyWrong note` });
    });
    const texts = q.options.map((o) => o.text.trim());
    if (new Set(texts).size !== texts.length) ctx.addIssue({ code: "custom", message: "options must be distinct" });
    const needsCode = !["theory", "reference"].includes(q.verify.kind);
    if (needsCode && !q.variants) ctx.addIssue({ code: "custom", message: `verify.kind=${q.verify.kind} needs code variants` });
  }));
export type QuestionInput = z.output<typeof QuestionInput>;

export const QuestionFile = z.array(QuestionInput);

/* ---------------- flashcards ---------------- */

export const FlashcardFile = z.object({
  nodeId: kebab,
  cards: z.array(z.object({ id: kebab, front: z.string().min(2), back: z.string().min(1), tags: z.array(z.string()).default([]) })).min(1),
});

/* ---------------- lessons ---------------- */

export const LESSON_SECTION_KINDS = [
  "objectives", "concept", "visual", "worked-examples", "language-differences", "traps", "complexity", "cheat-sheet", "check",
] as const;
export const LessonSectionKind = z.enum(LESSON_SECTION_KINDS);

export const LessonFrontmatter = z.object({
  node: kebab,
  title: z.string(),
  version: z.string().default("1"),
});
