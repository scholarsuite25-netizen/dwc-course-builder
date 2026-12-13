import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";
import { db } from "../db";
import { SYSTEM_PROMPT } from "./prompts";
import { mockOutput } from "./mock";

export const MODEL = process.env.CLAUDE_MODEL || "claude-opus-5-5";

export type Kind = "concepts" | "brief" | "blueprint" | "lesson" | "assessment" | "capstone";

let client: Anthropic | null = null;
function anthropic() {
  // Reads ANTHROPIC_API_KEY from the environment.
  client ??= new Anthropic();
  return client;
}

export class AIError extends Error {}

/**
 * One structured call to Claude. Output is validated against `schema`;
 * every call is logged to the Generation table for cost tracking.
 */
export async function generate<S extends z.ZodType>(opts: {
  kind: Kind;
  schema: S;
  prompt: string;
  courseId: string;
  effort?: "low" | "medium" | "high";
}): Promise<z.infer<S>> {
  if (process.env.AI_MOCK === "1") {
    const out = opts.schema.parse(mockOutput(opts.kind, opts.prompt));
    await db.generation.create({
      data: { courseId: opts.courseId, kind: opts.kind, model: "mock", inputTokens: 0, outputTokens: 0 },
    });
    return out;
  }

  let response;
  try {
    response = await anthropic().beta.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: opts.prompt }],
      thinking: { type: "adaptive" },
      output_config: { effort: opts.effort ?? "medium", format: betaZodOutputFormat(opts.schema) },
      // If a safety classifier declines, the API re-runs the request on a fallback model.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
    });
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) throw new AIError("Claude is busy (rate limit). Try again in a minute.");
    if (err instanceof Anthropic.AuthenticationError) throw new AIError("The Anthropic API key is missing or invalid.");
    if (err instanceof Anthropic.APIConnectionError) throw new AIError("Could not reach the Anthropic API.");
    if (err instanceof Anthropic.APIError) throw new AIError(`Claude API error: ${err.message}`);
    throw err;
  }

  await db.generation.create({
    data: {
      courseId: opts.courseId,
      kind: opts.kind,
      model: response.model,
      inputTokens: response.usage.input_tokens,
      outputTokens: response.usage.output_tokens,
    },
  });

  if (response.stop_reason === "refusal") throw new AIError("Claude declined this request. Try rewording the idea.");
  if (response.stop_reason === "max_tokens") throw new AIError("The response was too long and got cut off. Try again.");
  if (!response.parsed_output) throw new AIError("Claude's answer could not be read. Try again.");
  return response.parsed_output as z.infer<S>;
}
