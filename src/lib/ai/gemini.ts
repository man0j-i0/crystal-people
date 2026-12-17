import "server-only";

import { CoachError } from "@/lib/ai/errors";

/**
 * Minimal Gemini REST transport.
 *
 * Uses the free-tier Generative Language API directly rather than an SDK: the
 * app makes exactly one kind of call, and a single `fetch` is easier to reason
 * about (and to time out) than another dependency.
 *
 * The API key is read from the server environment and is never sent to, or
 * referenced by, client code.
 */

const API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";
const DEFAULT_MODEL = "gemini-2.5-flash";
const REQUEST_TIMEOUT_MS = 25_000;

/** Subset of the OpenAPI schema dialect Gemini accepts for structured output. */
export interface GeminiResponseSchema {
  type: "OBJECT" | "ARRAY" | "STRING" | "NUMBER" | "INTEGER" | "BOOLEAN";
  properties?: Record<string, GeminiResponseSchema>;
  items?: GeminiResponseSchema;
  required?: string[];
  propertyOrdering?: string[];
  description?: string;
  minItems?: number;
  maxItems?: number;
}

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}

export function geminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
}

interface GenerateJsonOptions {
  systemInstruction: string;
  prompt: string;
  responseSchema: GeminiResponseSchema;
  temperature?: number;
}

interface GeminiCandidate {
  content?: { parts?: Array<{ text?: string }> };
  finishReason?: string;
}

interface GeminiResponseBody {
  candidates?: GeminiCandidate[];
  promptFeedback?: { blockReason?: string };
  error?: { message?: string; status?: string };
}

/**
 * Calls Gemini and returns the raw JSON text of the single candidate.
 *
 * Every failure mode is translated into a `CoachError` with a stable code so
 * the route handler never leaks provider internals to the browser.
 */
export async function generateJson({
  systemInstruction,
  prompt,
  responseSchema,
  temperature = 0.25,
}: GenerateJsonOptions): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new CoachError(
      "not_configured",
      "GEMINI_API_KEY is not set on the server.",
      503,
    );
  }

  let response: Response;
  try {
    response = await fetch(
      `${API_BASE}/${encodeURIComponent(geminiModel())}:generateContent`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            temperature,
            responseMimeType: "application/json",
            responseSchema,
            maxOutputTokens: 1600,
          },
        }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        cache: "no-store",
      },
    );
  } catch (cause) {
    const timedOut = cause instanceof Error && cause.name === "TimeoutError";
    throw new CoachError(
      "upstream_error",
      timedOut
        ? "The AI service took too long to respond."
        : "Could not reach the AI service.",
      504,
    );
  }

  const rawText = await response.text();
  let body: GeminiResponseBody;
  try {
    body = JSON.parse(rawText) as GeminiResponseBody;
  } catch {
    throw new CoachError(
      "invalid_response",
      "The AI service returned a response that could not be read.",
    );
  }

  if (!response.ok) {
    if (response.status === 429) {
      throw new CoachError(
        "rate_limited",
        "The AI service rate limit has been reached. Try again in a minute.",
        429,
      );
    }
    if (response.status === 400 || response.status === 403) {
      throw new CoachError(
        "not_configured",
        "The AI service rejected the API key or request. Check GEMINI_API_KEY and GEMINI_MODEL.",
        503,
      );
    }
    throw new CoachError(
      "upstream_error",
      body.error?.message
        ? `The AI service returned an error (${response.status}).`
        : `The AI service is unavailable (${response.status}).`,
    );
  }

  if (body.promptFeedback?.blockReason) {
    throw new CoachError(
      "invalid_response",
      "The AI service declined to answer this request.",
    );
  }

  const candidate = body.candidates?.[0];
  const text = candidate?.content?.parts
    ?.map((part) => part.text ?? "")
    .join("")
    .trim();

  if (!text) {
    throw new CoachError(
      "invalid_response",
      candidate?.finishReason === "MAX_TOKENS"
        ? "The AI response was cut short. Try again."
        : "The AI service returned an empty response.",
    );
  }

  return text;
}
