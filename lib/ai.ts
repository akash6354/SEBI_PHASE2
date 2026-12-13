/**
 * AI access (SPEC §5). Used only for Paper 1 grading, explain-back grading, the AI tutor and theory blind
 * passes. Every caller must handle `aiAvailable() === false`: the app works without a key.
 *
 * Two providers (docs/DECISIONS.md D-017):
 *  - groq      — free tier, OpenAI-compatible API, plain fetch. Used when GROQ_API_KEY is set
 *                (or AI_PROVIDER=groq). Models: GROQ_MODEL (default openai/gpt-oss-120b) and a second,
 *                different-family model GROQ_MODEL_2 (default qwen/qwen3.8-27b) for the second blind pass.
 *  - anthropic — the spec's default. Used when ANTHROPIC_API_KEY is set and no Groq key is.
 */
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";

type Provider = "groq" | "anthropic" | null;

function groqKey(): string | undefined {
  if (process.env.GROQ_API_KEY) return process.env.GROQ_API_KEY;
  // A Groq key pasted into ANTHROPIC_API_KEY still works.
  if (process.env.ANTHROPIC_API_KEY?.startsWith("gsk_")) return process.env.ANTHROPIC_API_KEY;
  return undefined;
}

export function aiProvider(): Provider {
  const forced = process.env.AI_PROVIDER;
  if (forced === "groq") return groqKey() ? "groq" : null;
  if (forced === "anthropic") return process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN ? "anthropic" : null;
  if (groqKey()) return "groq";
  if (process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN) return "anthropic";
  return null;
}

export function aiAvailable(): boolean {
  return aiProvider() !== null;
}

/** Primary model for the active provider. */
export const AI_MODEL = (() => {
  if (aiProvider() === "groq") return process.env.GROQ_MODEL || "openai/gpt-oss-120b";
  return process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";
})();

/** A second, independent model (different family) for the second theory blind pass. */
export const AI_MODEL_2 = (() => {
  if (aiProvider() === "groq") return process.env.GROQ_MODEL_2 || "qwen/qwen3.8-27b";
  return process.env.ANTHROPIC_MODEL_2 || AI_MODEL;
})();

/** Human-readable "provider · model" for Settings. */
export function aiLabel(): string {
  const p = aiProvider();
  return p ? `${p} · ${AI_MODEL}` : "none";
}

export class AiRefusal extends Error {}

// ───────────────────────────── Anthropic ─────────────────────────────

/**
 * Server-side refusal fallback: if a safety classifier declines, the API re-runs the request on a fallback
 * model chosen by refusal category, inside the same call (Claude API only).
 */
const FALLBACK = { betas: ["server-side-fallback-2026-07-01"] as string[], fallbacks: "default" as const };

let _client: Anthropic | null = null;
function anthropic(): Anthropic {
  if (!_client) _client = new Anthropic();
  return _client;
}

// ─────────────────────────────── Groq ────────────────────────────────

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
type ChatMsg = { role: "system" | "user" | "assistant"; content: string };

/** Model-specific knobs: gpt-oss takes reasoning_effort and supports strict JSON schema; others hide reasoning. */
function groqModelParams(model: string, effort: "low" | "medium" | "high") {
  if (model.startsWith("openai/gpt-oss")) return { reasoning_effort: effort, include_reasoning: false };
  return { reasoning_format: "hidden" };
}
const supportsStrictSchema = (model: string) => model.startsWith("openai/gpt-oss");

/** POST to Groq, waiting out free-tier rate limits (429) a few times. */
async function groqFetch(body: Record<string, unknown>): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(GROQ_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${groqKey()}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.status !== 429 || attempt >= 4) return res;
    const wait = Math.min(60, Number(res.headers.get("retry-after")) || 5 * (attempt + 1));
    await new Promise((r) => setTimeout(r, wait * 1000));
  }
}

async function groqError(res: Response): Promise<Error> {
  const text = await res.text();
  return new Error(`Groq ${res.status}: ${text.slice(0, 400)}`);
}

function jsonSchemaOf(schema: z.ZodType): Record<string, unknown> {
  const { $schema: _drop, ...rest } = z.toJSONSchema(schema) as Record<string, unknown>;
  void _drop;
  return rest;
}

async function groqJson<S extends z.ZodType>(p: { schema: S; system: string; user: string; effort: "low" | "medium" | "high"; maxTokens: number; model: string }): Promise<z.infer<S>> {
  const jsonSchema = jsonSchemaOf(p.schema);
  const base = { model: p.model, max_completion_tokens: p.maxTokens, ...groqModelParams(p.model, p.effort) };
  const strict = supportsStrictSchema(p.model);
  // Non-strict models get the schema in the prompt and JSON mode.
  const system = strict ? p.system : `${p.system}\n\nReply with ONLY a JSON object matching this JSON Schema:\n${JSON.stringify(jsonSchema)}`;
  const messages: ChatMsg[] = [{ role: "system", content: system }, { role: "user", content: p.user }];
  const responseFormat = strict
    ? { type: "json_schema", json_schema: { name: "result", strict: true, schema: jsonSchema } }
    : { type: "json_object" };

  let lastErr: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    const res = await groqFetch({ ...base, messages, response_format: responseFormat });
    if (!res.ok) {
      lastErr = await groqError(res);
      if (res.status === 400) continue; // e.g. json_validate_failed — try once more
      throw lastErr;
    }
    const data = (await res.json()) as { choices: { message: { content: string | null }; finish_reason: string }[] };
    const content = data.choices[0]?.message.content ?? "";
    try {
      const parsed = p.schema.safeParse(JSON.parse(content));
      if (parsed.success) return parsed.data as z.infer<S>;
      lastErr = new Error(`AI response did not match the schema: ${parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`);
    } catch (e) {
      lastErr = new Error(`AI response was not JSON (finish_reason ${data.choices[0]?.finish_reason}): ${String(e)}`);
    }
  }
  throw lastErr;
}

async function* groqStream(p: { system: string; messages: { role: "user" | "assistant"; content: string }[] }): AsyncGenerator<string, string> {
  const res = await groqFetch({
    model: AI_MODEL,
    max_completion_tokens: 4096,
    stream: true,
    messages: [{ role: "system", content: p.system }, ...p.messages],
    ...groqModelParams(AI_MODEL, "low"),
  });
  if (!res.ok || !res.body) throw await groqError(res);
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  let full = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    const lines = buf.split("\n");
    buf = lines.pop() ?? "";
    for (const line of lines) {
      const t = line.trim();
      if (!t.startsWith("data:")) continue;
      const payload = t.slice(5).trim();
      if (payload === "[DONE]") return full;
      try {
        const j = JSON.parse(payload) as { choices?: { delta?: { content?: string } }[] };
        const piece = j.choices?.[0]?.delta?.content;
        if (piece) { full += piece; yield piece; }
      } catch { /* partial or keep-alive line */ }
    }
  }
  return full;
}

// ─────────────────────────────── API ─────────────────────────────────

/**
 * One structured call: the response is validated against the Zod schema. Consistency comes from a fixed
 * rubric, a fixed prompt and a schema-constrained output (docs/DECISIONS.md D-014).
 */
export async function aiJson<S extends z.ZodType>(params: {
  schema: S;
  system: string;
  user: string;
  effort?: "low" | "medium" | "high";
  maxTokens?: number;
  /** Override the model (e.g. AI_MODEL_2 for the second blind pass). */
  model?: string;
}): Promise<z.infer<S>> {
  const provider = aiProvider();
  if (!provider) throw new Error("AI features need GROQ_API_KEY or ANTHROPIC_API_KEY");
  const effort = params.effort ?? "medium";
  if (provider === "groq") {
    return groqJson({ schema: params.schema, system: params.system, user: params.user, effort, maxTokens: params.maxTokens ?? 8192, model: params.model ?? AI_MODEL });
  }
  const res = await anthropic().beta.messages.parse({
    model: params.model ?? AI_MODEL,
    max_tokens: params.maxTokens ?? 16000,
    system: [{ type: "text", text: params.system, cache_control: { type: "ephemeral" } }],
    messages: [{ role: "user", content: params.user }],
    output_config: { format: betaZodOutputFormat(params.schema), effort },
    ...FALLBACK,
  });
  if (res.stop_reason === "refusal") throw new AiRefusal("The model declined this request.");
  if (res.parsed_output == null) throw new Error(`AI response did not match the schema (stop_reason ${res.stop_reason})`);
  return res.parsed_output as z.infer<S>;
}

/** Streams a tutor reply as plain text chunks. */
export async function* aiStream(params: { system: string; messages: { role: "user" | "assistant"; content: string }[] }): AsyncGenerator<string, string> {
  const provider = aiProvider();
  if (!provider) throw new Error("AI features need GROQ_API_KEY or ANTHROPIC_API_KEY");
  if (provider === "groq") return yield* groqStream(params);
  const stream = anthropic().beta.messages.stream({
    model: AI_MODEL,
    max_tokens: 8000,
    system: [{ type: "text", text: params.system, cache_control: { type: "ephemeral" } }],
    messages: params.messages,
    output_config: { effort: "low" },
    ...FALLBACK,
  });
  let full = "";
  for await (const event of stream) {
    if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
      full += event.delta.text;
      yield event.delta.text;
    }
  }
  const final = await stream.finalMessage();
  if (final.stop_reason === "refusal") yield "\n\n(The model declined to answer this.)";
  return full;
}
