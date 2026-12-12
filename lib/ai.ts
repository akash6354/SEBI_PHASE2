/**
 * Anthropic API access (SPEC §5). Used only for Paper 1 grading, explain-back grading, the AI tutor and
 * theory blind passes. Every caller must handle `aiAvailable() === false`: the app works without a key.
 */
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";

/** Model from the environment (SPEC §5); the spec's default is claude-sonnet-5-5. */
export const AI_MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";

/**
 * Server-side refusal fallback: if a safety classifier declines, the API re-runs the request on a fallback
 * model chosen by refusal category, inside the same call (Claude API only).
 */
const FALLBACK = { betas: ["server-side-fallback-2026-07-01"] as string[], fallbacks: "default" as const };

let _client: Anthropic | null = null;
export function aiAvailable(): boolean {
  return !!process.env.ANTHROPIC_API_KEY || !!process.env.ANTHROPIC_AUTH_TOKEN;
}
export function aiClient(): Anthropic {
  if (!aiAvailable()) throw new Error("AI features need ANTHROPIC_API_KEY");
  if (!_client) _client = new Anthropic();
  return _client;
}

export class AiRefusal extends Error {}

/**
 * One structured call: the response is validated against the Zod schema. Sampling parameters
 * (temperature) are no longer accepted by the API, so consistency comes from a fixed rubric, a fixed
 * prompt and a schema-constrained output (docs/DECISIONS.md D-014).
 */
export async function aiJson<S extends z.ZodType>(params: {
  schema: S;
  system: string;
  user: string;
  effort?: "low" | "medium" | "high";
  maxTokens?: number;
}): Promise<z.infer<S>> {
  const res = await aiClient().beta.messages.parse({
    model: AI_MODEL,
    max_tokens: params.maxTokens ?? 16000,
    system: [{ type: "text", text: params.system, cache_control: { type: "ephemeral" } }],
    messages: [{ role: "user", content: params.user }],
    output_config: { format: betaZodOutputFormat(params.schema), effort: params.effort ?? "medium" },
    ...FALLBACK,
  });
  if (res.stop_reason === "refusal") throw new AiRefusal("The model declined this request.");
  if (res.parsed_output == null) throw new Error(`AI response did not match the schema (stop_reason ${res.stop_reason})`);
  return res.parsed_output as z.infer<S>;
}

/** Streams a tutor reply as plain text chunks. */
export async function* aiStream(params: { system: string; messages: { role: "user" | "assistant"; content: string }[] }): AsyncGenerator<string, string> {
  const stream = aiClient().beta.messages.stream({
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
